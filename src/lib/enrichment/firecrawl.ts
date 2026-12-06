import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

export const CompanyResearchSchema = z.object({
  name: z.string(),
  domain: z.string(),
  website_url: z.string(),
  summary: z.string(),
  products: z.array(
    z.object({
      name: z.string(),
      description: z.string(),
    })
  ),
  signals: z.array(
    z.object({
      type: z.enum(["product", "engineering", "hiring", "docs", "changelog"]),
      summary: z.string(),
      evidenceUrl: z.string(),
    })
  ),
});

export type CompanyResearch = z.infer<typeof CompanyResearchSchema>;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export function normalizeDomain(input: string): string {
  const trimmed = input.trim().toLowerCase();
  try {
    const url = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return trimmed.replace(/^(https?:\/\/)?(www\.)?/, "").split("/")[0];
  }
}

async function scrapePageMarkdown(url: string): Promise<string> {
  const apiKey = process.env.FIRECRAWL_API_KEY;
  if (!apiKey) return "";

  const res = await fetch("https://api.firecrawl.dev/v1/scrape", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      url,
      formats: ["markdown"],
      onlyMainContent: true,
    }),
  });

  if (!res.ok) return "";
  const data = (await res.json()) as { data?: { markdown?: string } };
  return data.data?.markdown?.slice(0, 12000) ?? "";
}

async function searchCompanyPages(query: string): Promise<Array<{ url: string; title: string; markdown: string }>> {
  const apiKey = process.env.FIRECRAWL_API_KEY;
  if (!apiKey) return [];

  const res = await fetch("https://api.firecrawl.dev/v1/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      query,
      limit: 5,
      scrapeOptions: { formats: ["markdown"] },
    }),
  });

  if (!res.ok) return [];
  const data = (await res.json()) as {
    data?: Array<{ url?: string; title?: string; markdown?: string }>;
  };

  return (data.data ?? [])
    .filter((item) => item.url)
    .map((item) => ({
      url: item.url!,
      title: item.title ?? "",
      markdown: (item.markdown ?? "").slice(0, 5000),
    }));
}

export async function researchCompanyWeb(requestedInput: string): Promise<CompanyResearch> {
  const looksLikeDomain = requestedInput.includes(".");
  const candidateDomain = looksLikeDomain ? normalizeDomain(requestedInput) : "";
  const websiteUrl = candidateDomain ? `https://${candidateDomain}` : "";

  const [homepageMd, searchResults] = await Promise.all([
    websiteUrl ? scrapePageMarkdown(websiteUrl) : Promise.resolve(""),
    searchCompanyPages(
      candidateDomain
        ? `site:${candidateDomain} (product OR engineering OR changelog OR careers OR docs)`
        : `${requestedInput} official website product engineering blog careers`
    ),
  ]);

  const prompt = `Analyze the following public web content for "${requestedInput}" and extract structured company intelligence.
Only cite URLs that actually appear in the provided sources.

Homepage URL: ${websiteUrl || "Unknown (infer from sources)"}
Homepage Markdown:
${homepageMd || "Not available"}

Search Results:
${JSON.stringify(searchResults, null, 2)}

Return strictly valid JSON:
{
  "name": "Official company name",
  "domain": "example.com",
  "website_url": "https://example.com",
  "summary": "2-sentence overview of what the company builds",
  "products": [{ "name": "...", "description": "..." }],
  "signals": [
    {
      "type": "product | engineering | hiring | docs | changelog",
      "summary": "Concrete observation or potential improvement area",
      "evidenceUrl": "https://..."
    }
  ]
}`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: { responseMimeType: "application/json" },
  });

  const parsed = JSON.parse(response.text ?? "{}");
  return CompanyResearchSchema.parse(parsed);
}

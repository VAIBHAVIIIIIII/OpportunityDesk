import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type { ParsedResume } from "./resume-parser";

export const TailoredProposalsSchema = z.object({
  proposals: z.array(
    z.object({
      track: z.string(),
      signal_summary: z.string(),
      evidence_url: z.string().optional(),
      inferred_challenge: z.string(),
      proposed_solution: z.string(),
      expected_outcome: z.string(),
      fit_score: z.number().int().min(0).max(100),
      email_subject: z.string(),
      email_body: z.string(),
    })
  ),
});

export type TailoredProposalsResult = z.infer<typeof TailoredProposalsSchema>;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

interface CompanyContext {
  name: string;
  domain: string;
  summary: string | null;
  products: unknown;
  signals: unknown;
}

export async function generateTailoredProposals(
  company: CompanyContext,
  resume: ParsedResume,
  targetRoles: string[]
): Promise<TailoredProposalsResult> {
  const prompt = `You are a technical career strategist helping a candidate pitch a company with concrete, helpful product/engineering improvements tailored to their actual background.

Candidate Target Roles: ${targetRoles.join(", ") || "Software / Product Intern"}
Candidate Profile:
${JSON.stringify(resume, null, 2)}

Company: ${company.name} (${company.domain})
Company Summary: ${company.summary ?? "N/A"}
Products: ${JSON.stringify(company.products)}
Public Signals: ${JSON.stringify(company.signals)}

Generate 2 to 3 specific, non-generic product/engineering proposals framed as informed hypotheses (never claim insider knowledge). Each proposal MUST connect directly to the candidate's real skills/projects and include a concise, ready-to-send cold outreach email.

Return strictly valid JSON:
{
  "proposals": [
    {
      "track": "Backend | Frontend | AI/ML | Product",
      "signal_summary": "Public signal observed",
      "evidence_url": "https://...",
      "inferred_challenge": "Specific product/engineering gap",
      "proposed_solution": "Concrete tweak or feature the candidate could build",
      "expected_outcome": "Measurable impact",
      "fit_score": 85,
      "email_subject": "Short, specific subject line",
      "email_body": "Concise 100-140 word personalized email referencing the proposal and candidate's relevant project"
    }
  ]
}`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-pro",
    contents: prompt,
    config: { responseMimeType: "application/json" },
  });

  const parsed = JSON.parse(response.text ?? "{}");
  return TailoredProposalsSchema.parse(parsed);
}

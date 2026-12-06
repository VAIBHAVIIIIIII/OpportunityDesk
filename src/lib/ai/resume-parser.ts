import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

export const ParsedResumeSchema = z.object({
  summary: z.string(),
  skills: z.array(z.string()),
  target_tracks: z.array(z.string()),
  projects: z.array(
    z.object({
      name: z.string(),
      description: z.string(),
      tech_stack: z.array(z.string()),
    })
  ),
  experience: z.array(
    z.object({
      role: z.string(),
      company: z.string(),
      highlights: z.array(z.string()),
    })
  ),
});

export type ParsedResume = z.infer<typeof ParsedResumeSchema>;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function parseResumeWithAI(
  rawText: string,
  targetRoles: string[]
): Promise<ParsedResume> {
  const prompt = `Extract a structured candidate profile from this resume text.
Target roles specified by candidate: ${targetRoles.join(", ") || "Not specified"}.

Return strictly valid JSON matching:
{
  "summary": "2-sentence candidate summary",
  "skills": ["skill1", "skill2"],
  "target_tracks": ["e.g. Backend", "Full-Stack", "AI/ML", "Product"],
  "projects": [{ "name": "...", "description": "...", "tech_stack": ["..."] }],
  "experience": [{ "role": "...", "company": "...", "highlights": ["..."] }]
}

Resume text:
${rawText.slice(0, 15000)}`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: { responseMimeType: "application/json" },
  });

  const parsed = JSON.parse(response.text ?? "{}");
  return ParsedResumeSchema.parse(parsed);
}

import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { researchCompany } from "@/inngest/research-company";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [researchCompany],
});

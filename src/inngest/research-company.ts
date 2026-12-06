import { inngest } from "./client";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeDomain, researchCompanyWeb } from "@/lib/enrichment/firecrawl";
import { findCompanyContacts } from "@/lib/enrichment/contacts";
import { generateTailoredProposals } from "@/lib/ai/proposal-generator";
import type { ParsedResume } from "@/lib/ai/resume-parser";

const CACHE_TTL_DAYS = 14;

export const researchCompany = inngest.createFunction(
  {
    id: "research-company",
    retries: 2,
    onFailure: async ({ event }) => {
      const { jobId, userId } = event.data.event.data as {
        jobId: string;
        userId: string;
      };
      const supabase = createAdminClient();

      await supabase
        .from("research_jobs")
        .update({
          status: "failed",
          error_message: event.data.error.message,
          completed_at: new Date().toISOString(),
        })
        .eq("id", jobId);

      await supabase.rpc("refund_credit", {
        p_user_id: userId,
        p_reason: "Refund: research job failed",
        p_reference_id: jobId,
      });
    },
  },
  { event: "opportunitydesk/company.research.requested" },
  async ({ event, step }) => {
    const { jobId, userId, requestedInput } = event.data as {
      jobId: string;
      userId: string;
      requestedInput: string;
    };

    const supabase = createAdminClient();

    await step.run("mark-job-running", async () => {
      await supabase
        .from("research_jobs")
        .update({ status: "running" })
        .eq("id", jobId);
    });

    const company = await step.run("research-or-load-company", async () => {
      const candidateDomain = requestedInput.includes(".")
        ? normalizeDomain(requestedInput)
        : null;

      if (candidateDomain) {
        const { data: cached } = await supabase
          .from("companies")
          .select("*")
          .eq("domain", candidateDomain)
          .single();

        if (cached?.last_researched_at) {
          const ageMs = Date.now() - new Date(cached.last_researched_at).getTime();
          if (ageMs < CACHE_TTL_DAYS * 24 * 60 * 60 * 1000) {
            return cached;
          }
        }
      }

      const research = await researchCompanyWeb(requestedInput);
      const { data: upserted, error } = await supabase
        .from("companies")
        .upsert(
          {
            domain: research.domain,
            name: research.name,
            website_url: research.website_url,
            summary: research.summary,
            products: research.products,
            signals: research.signals,
            last_researched_at: new Date().toISOString(),
          },
          { onConflict: "domain" }
        )
        .select()
        .single();

      if (error || !upserted) {
        throw new Error(error?.message ?? "Failed to save researched company");
      }

      const contacts = await findCompanyContacts(research.domain);
      if (contacts.length > 0) {
        await supabase.from("company_contacts").delete().eq("company_id", upserted.id);
        await supabase.from("company_contacts").insert(
          contacts.map((c) => ({
            company_id: upserted.id,
            name: c.name,
            title: c.title,
            email: c.email,
            email_verified: c.email_verified,
            profile_url: c.profile_url,
            source: c.source,
          }))
        );
      }

      return upserted;
    });

    await step.run("generate-tailored-proposals", async () => {
      const [{ data: profile }, { data: resume }, { data: contacts }] = await Promise.all([
        supabase.from("profiles").select("target_roles").eq("id", userId).single(),
        supabase
          .from("resumes")
          .select("id, parsed_profile")
          .eq("user_id", userId)
          .eq("is_active", true)
          .single(),
        supabase
          .from("company_contacts")
          .select("id, email, email_verified")
          .eq("company_id", company.id)
          .order("email_verified", { ascending: false })
          .limit(1),
      ]);

      const fallbackResume: ParsedResume = {
        summary: "Candidate exploring software and product internships.",
        skills: [],
        target_tracks: profile?.target_roles ?? [],
        projects: [],
        experience: [],
      };

      const generated = await generateTailoredProposals(
        company,
        (resume?.parsed_profile as ParsedResume) ?? fallbackResume,
        profile?.target_roles ?? []
      );

      const primaryContact = contacts?.[0] ?? null;

      for (const item of generated.proposals) {
        const { data: proposal } = await supabase
          .from("proposals")
          .insert({
            user_id: userId,
            company_id: company.id,
            resume_id: resume?.id ?? null,
            track: item.track,
            signal_summary: item.signal_summary,
            evidence_url: item.evidence_url ?? null,
            inferred_challenge: item.inferred_challenge,
            proposed_solution: item.proposed_solution,
            expected_outcome: item.expected_outcome,
            fit_score: item.fit_score,
            status: "pending",
          })
          .select()
          .single();

        if (!proposal) continue;

        await supabase.from("outreach_emails").insert({
          user_id: userId,
          proposal_id: proposal.id,
          contact_id: primaryContact?.id ?? null,
          recipient_email: primaryContact?.email ?? null,
          subject: item.email_subject,
          body: item.email_body,
          send_method: primaryContact?.email ? "gmail_api" : "manual",
          status: "draft",
        });
      }
    });

    await step.run("mark-job-completed", async () => {
      await supabase
        .from("research_jobs")
        .update({
          company_id: company.id,
          status: "completed",
          completed_at: new Date().toISOString(),
        })
        .eq("id", jobId);
    });

    return { jobId, companyId: company.id };
  }
);

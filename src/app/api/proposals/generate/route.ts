import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateTailoredProposals } from "@/lib/ai/proposal-generator";
import type { ParsedResume } from "@/lib/ai/resume-parser";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId } = (await req.json()) as { companyId?: string };
    if (!companyId) {
      return NextResponse.json({ error: "companyId is required" }, { status: 400 });
    }

    const [{ data: profile }, { data: resume }, { data: company }] = await Promise.all([
      supabase.from("profiles").select("target_roles").eq("id", user.id).single(),
      supabase
        .from("resumes")
        .select("id, parsed_profile")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .single(),
      supabase.from("companies").select("*").eq("id", companyId).single(),
    ]);

    if (!resume) {
      return NextResponse.json(
        { error: "Upload an active resume before generating proposals" },
        { status: 400 }
      );
    }
    if (!company) {
      return NextResponse.json({ error: "Company not found" }, { status: 404 });
    }

    const result = await generateTailoredProposals(
      company,
      resume.parsed_profile as ParsedResume,
      profile?.target_roles ?? []
    );

    const createdProposals = [];
    for (const item of result.proposals) {
      const { data: proposal, error: propError } = await supabase
        .from("proposals")
        .insert({
          user_id: user.id,
          company_id: company.id,
          resume_id: resume.id,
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

      if (propError || !proposal) continue;

      await supabase.from("outreach_emails").insert({
        user_id: user.id,
        proposal_id: proposal.id,
        subject: item.email_subject,
        body: item.email_body,
        send_method: "manual",
        status: "draft",
      });

      createdProposals.push(proposal);
    }

    return NextResponse.json({ proposals: createdProposals });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to generate proposals";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

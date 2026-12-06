import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { inngest } from "@/inngest/client";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: jobs, error } = await supabase
    .from("research_jobs")
    .select("*, company:companies(id, name, domain, website_url)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ jobs });
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { companyInput } = (await req.json()) as { companyInput?: string };
  const cleanedInput = companyInput?.trim();
  if (!cleanedInput) {
    return NextResponse.json(
      { error: "Company name or URL is required" },
      { status: 400 }
    );
  }

  const { data: job, error: jobError } = await supabase
    .from("research_jobs")
    .insert({
      user_id: user.id,
      requested_input: cleanedInput,
      status: "queued",
    })
    .select()
    .single();

  if (jobError || !job) {
    return NextResponse.json(
      { error: jobError?.message ?? "Failed to queue job" },
      { status: 500 }
    );
  }

  const { data: deducted, error: creditError } = await supabase.rpc(
    "deduct_credit",
    {
      p_user_id: user.id,
      p_reason: `Company research: ${cleanedInput}`,
      p_reference_id: job.id,
    }
  );

  if (creditError || !deducted) {
    await supabase.from("research_jobs").delete().eq("id", job.id);
    return NextResponse.json(
      { error: "Insufficient credits. Please upgrade or top up." },
      { status: 402 }
    );
  }

  await inngest.send({
    name: "opportunitydesk/company.research.requested",
    data: {
      jobId: job.id,
      userId: user.id,
      requestedInput: cleanedInput,
    },
  });

  return NextResponse.json({ job }, { status: 202 });
}

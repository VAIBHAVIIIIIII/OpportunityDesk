import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: proposals, error } = await supabase
    .from("proposals")
    .select(
      `
      *,
      company:companies(
        id, name, domain, website_url, summary,
        contacts:company_contacts(id, name, title, email, email_verified, profile_url)
      ),
      outreach:outreach_emails(*)
    `
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ proposals });
}

export async function PATCH(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    proposalId?: string;
    proposalStatus?: "pending" | "approved" | "rejected";
    reviewNotes?: string;
    outreachId?: string;
    outreachStatus?: "draft" | "sent" | "replied" | "interviewing" | "archived";
  };

  if (body.proposalId) {
    const updates: Record<string, unknown> = {};
    if (body.proposalStatus) updates.status = body.proposalStatus;
    if (body.reviewNotes !== undefined) updates.review_notes = body.reviewNotes;

    const { error } = await supabase
      .from("proposals")
      .update(updates)
      .eq("id", body.proposalId)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  if (body.outreachId && body.outreachStatus) {
    const { error } = await supabase
      .from("outreach_emails")
      .update({ status: body.outreachStatus })
      .eq("id", body.outreachId)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true });
}

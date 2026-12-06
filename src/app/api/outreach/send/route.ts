import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendViaGmailApi } from "@/lib/gmail/send";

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

    const { outreachId, subject, body, recipientEmail, markManualSent } =
      (await req.json()) as {
        outreachId: string;
        subject: string;
        body: string;
        recipientEmail?: string | null;
        markManualSent?: boolean;
      };

    const { data: outreach, error: fetchError } = await supabase
      .from("outreach_emails")
      .select("*")
      .eq("id", outreachId)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !outreach) {
      return NextResponse.json({ error: "Draft not found" }, { status: 404 });
    }

    const targetEmail = recipientEmail?.trim() || outreach.recipient_email;

    // Approve associated proposal upon explicit user send
    await supabase
      .from("proposals")
      .update({ status: "approved" })
      .eq("id", outreach.proposal_id)
      .eq("user_id", user.id);

    if (markManualSent || !targetEmail) {
      const { data: updated, error: updateError } = await supabase
        .from("outreach_emails")
        .update({
          subject,
          body,
          recipient_email: targetEmail ?? null,
          send_method: "manual",
          status: "sent",
          sent_at: new Date().toISOString(),
        })
        .eq("id", outreach.id)
        .select()
        .single();

      if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 500 });
      }
      return NextResponse.json({ outreach: updated, mode: "manual" });
    }

    await sendViaGmailApi({
      userId: user.id,
      to: targetEmail,
      subject,
      body,
    });

    const { data: updated, error: updateError } = await supabase
      .from("outreach_emails")
      .update({
        subject,
        body,
        recipient_email: targetEmail,
        send_method: "gmail_api",
        status: "sent",
        sent_at: new Date().toISOString(),
      })
      .eq("id", outreach.id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ outreach: updated, mode: "gmail_api" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send outreach";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

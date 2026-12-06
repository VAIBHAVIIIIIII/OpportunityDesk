import { createAdminClient } from "@/lib/supabase/admin";

interface SendEmailParams {
  userId: string;
  to: string;
  subject: string;
  body: string;
}

async function getValidAccessToken(userId: string): Promise<{ accessToken: string; fromEmail: string | null }> {
  const supabase = createAdminClient();
  const { data: tokenRow, error } = await supabase
    .from("user_oauth_tokens")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (error || !tokenRow) {
    throw new Error("Gmail account is not connected.");
  }

  const isExpired = new Date(tokenRow.expires_at).getTime() <= Date.now() + 60_000;
  if (!isExpired) {
    return { accessToken: tokenRow.access_token, fromEmail: tokenRow.provider_email };
  }

  if (!tokenRow.refresh_token) {
    throw new Error("Gmail session expired. Please reconnect your Gmail account.");
  }

  const refreshRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: tokenRow.refresh_token,
      grant_type: "refresh_token",
    }),
  });

  if (!refreshRes.ok) {
    throw new Error("Failed to refresh Gmail token. Please reconnect Gmail.");
  }

  const refreshed = (await refreshRes.json()) as {
    access_token: string;
    expires_in: number;
  };

  const nextExpiresAt = new Date(Date.now() + refreshed.expires_in * 1000).toISOString();
  await supabase
    .from("user_oauth_tokens")
    .update({
      access_token: refreshed.access_token,
      expires_at: nextExpiresAt,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);

  return { accessToken: refreshed.access_token, fromEmail: tokenRow.provider_email };
}

function encodeRfc2822Email(to: string, subject: string, body: string, fromEmail?: string | null): string {
  const headers = [
    fromEmail ? `From: ${fromEmail}` : null,
    `To: ${to}`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
  ]
    .filter(Boolean)
    .join("\r\n");

  const rawMessage = `${headers}\r\n\r\n${body}`;
  return Buffer.from(rawMessage)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function sendViaGmailApi({ userId, to, subject, body }: SendEmailParams) {
  const { accessToken, fromEmail } = await getValidAccessToken(userId);
  const raw = encodeRfc2822Email(to, subject, body, fromEmail);

  const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gmail API send failed: ${errText}`);
  }

  return (await res.json()) as { id: string; threadId: string };
}

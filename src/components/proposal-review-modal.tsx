"use client";

import { useState } from "react";

export interface ContactItem {
  id: string;
  name: string;
  title: string | null;
  email: string | null;
  email_verified: boolean;
  profile_url: string | null;
}

export interface ProposalItem {
  id: string;
  track: string | null;
  signal_summary: string;
  evidence_url: string | null;
  inferred_challenge: string;
  proposed_solution: string;
  expected_outcome: string | null;
  fit_score: number | null;
  status: string;
  company: {
    id: string;
    name: string;
    domain: string;
    website_url: string;
    contacts: ContactItem[];
  };
  outreach: Array<{
    id: string;
    recipient_email: string | null;
    subject: string;
    body: string;
    status: string;
    send_method: string;
  }>;
}

interface ProposalReviewModalProps {
  proposal: ProposalItem;
  gmailConnected: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

export function ProposalReviewModal({
  proposal,
  gmailConnected,
  onClose,
  onUpdated,
}: ProposalReviewModalProps) {
  const draft = proposal.outreach[0];
  const contacts = proposal.company.contacts ?? [];
  const defaultEmail =
    draft?.recipient_email ?? contacts.find((c) => c.email)?.email ?? "";

  const [recipientEmail, setRecipientEmail] = useState(defaultEmail);
  const [subject, setSubject] = useState(draft?.subject ?? "");
  const [body, setBody] = useState(draft?.body ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasContactEmail = Boolean(recipientEmail.trim());
  const mailtoHref = `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  async function handleSend(markManualSent = false) {
    if (!draft) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/outreach/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outreachId: draft.id,
          subject,
          body,
          recipientEmail,
          markManualSent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to send");
      } else {
        onUpdated();
        onClose();
      }
    } catch {
      setError("Network error while sending email.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReject() {
    setSubmitting(true);
    await fetch("/api/outreach", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ proposalId: proposal.id, proposalStatus: "rejected" }),
    });
    setSubmitting(false);
    onUpdated();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-indigo-400">
              {proposal.track ?? "Engineering"} • Fit {proposal.fit_score ?? "--"}%
            </span>
            <h2 className="mt-1 text-xl font-semibold">{proposal.company.name}</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg px-2.5 py-1 text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            Close
          </button>
        </div>

        <div className="mt-4 space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm">
          <div>
            <p className="font-medium text-slate-300">Verified Signal</p>
            <p className="text-slate-400">{proposal.signal_summary}</p>
            {proposal.evidence_url && (
              <a
                href={proposal.evidence_url}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-indigo-400 underline"
              >
                View evidence source
              </a>
            )}
          </div>
          <div>
            <p className="font-medium text-slate-300">Inferred Challenge</p>
            <p className="text-slate-400">{proposal.inferred_challenge}</p>
          </div>
          <div>
            <p className="font-medium text-slate-300">Tailored Proposal</p>
            <p className="text-slate-200">{proposal.proposed_solution}</p>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-200">Outreach Draft</h3>
            {!hasContactEmail && (
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs text-amber-300">
                No verified email found — enter one or send manually
              </span>
            )}
          </div>

          {contacts.length > 0 && (
            <select
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
            >
              <option value="">Select enriched official...</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.email ?? ""}>
                  {c.name} ({c.title ?? "Team"}) — {c.email ?? "No email"}
                </option>
              ))}
            </select>
          )}

          <input
            type="email"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder="Recipient email (optional for manual send)"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
          />
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Email subject"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
          />
          <textarea
            rows={6}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
          />
        </div>

        {error && <p className="mt-3 text-xs text-rose-400">{error}</p>}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={handleReject}
            disabled={submitting}
            className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >
            Reject Proposal
          </button>

          <div className="flex items-center gap-2">
            {!gmailConnected && (
              <a
                href="/api/auth/gmail/connect"
                className="rounded-lg border border-indigo-500/50 px-3 py-2 text-sm text-indigo-300 hover:bg-indigo-500/10"
              >
                Connect Gmail
              </a>
            )}

            <a
              href={mailtoHref}
              onClick={() => handleSend(true)}
              className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:bg-slate-800"
            >
              Send Manually
            </a>

            {gmailConnected && hasContactEmail && (
              <button
                onClick={() => handleSend(false)}
                disabled={submitting}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {submitting ? "Sending..." : "Approve & Send via Gmail"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

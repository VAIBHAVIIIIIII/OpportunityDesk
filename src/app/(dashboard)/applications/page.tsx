"use client";

import { useEffect, useState, useCallback } from "react";
import type { ProposalItem } from "@/components/proposal-review-modal";

export default function ApplicationsPage() {
  const [items, setItems] = useState<ProposalItem[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/outreach");
    if (res.ok) {
      const data = await res.json();
      setItems(data.proposals ?? []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStage(outreachId: string, outreachStatus: string) {
    await fetch("/api/outreach", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ outreachId, outreachStatus }),
    });
    load();
  }

  const sentOrApproved = items.filter(
    (p) => p.status === "approved" || p.outreach[0]?.status === "sent"
  );

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Applications Tracker</h1>
          <p className="text-sm text-slate-400">
            Track sent outreach, replies, and interview stages.
          </p>
        </div>
        <a
          href="/explore"
          className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:bg-slate-800"
        >
          Back to Explore
        </a>
      </header>

      <div className="space-y-3">
        {sentOrApproved.map((item) => {
          const email = item.outreach[0];
          if (!email) return null;
          return (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4"
            >
              <div>
                <h2 className="font-semibold text-slate-100">{item.company.name}</h2>
                <p className="text-xs text-slate-400">
                  {email.subject} • {email.recipient_email ?? "Manual outreach"} (
                  {email.send_method})
                </p>
              </div>
              <select
                value={email.status}
                onChange={(e) => updateStage(email.id, e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-200"
              >
                <option value="draft">Draft</option>
                <option value="sent">Sent</option>
                <option value="replied">Replied</option>
                <option value="interviewing">Interviewing</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          );
        })}
      </div>
    </main>
  );
}

"use client";

import { useEffect, useState, useCallback } from "react";
import { AddCompanyDialog } from "@/components/add-company-dialog";
import {
  ProposalReviewModal,
  type ProposalItem,
} from "@/components/proposal-review-modal";

export default function ExplorePage() {
  const [proposals, setProposals] = useState<ProposalItem[]>([]);
  const [selected, setSelected] = useState<ProposalItem | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProposals = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/outreach");
      if (res.ok) {
        const data = await res.json();
        setProposals(data.proposals ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProposals();
  }, [loadProposals]);

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Explore Tailored Proposals</h1>
          <p className="text-sm text-slate-400">
            Review product tweaks matched to your resume and approve outreach.
          </p>
        </div>
        <a
          href="/applications"
          className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:bg-slate-800"
        >
          Applications Tracker
        </a>
      </header>

      <AddCompanyDialog onQueued={loadProposals} />

      {loading ? (
        <p className="text-sm text-slate-400">Loading proposals...</p>
      ) : proposals.length === 0 ? (
        <p className="text-sm text-slate-400">
          No proposals yet. Add a company above to start researching.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {proposals.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/50 p-5"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{p.track ?? "General"}</span>
                  <span>Fit {p.fit_score ?? "--"}%</span>
                </div>
                <h2 className="mt-1 text-lg font-semibold text-slate-100">
                  {p.company.name}
                </h2>
                <p className="mt-2 line-clamp-3 text-sm text-slate-300">
                  {p.proposed_solution}
                </p>
              </div>
              <button
                onClick={() => setSelected(p)}
                className="mt-4 w-full rounded-lg bg-slate-800 py-2 text-sm font-medium text-slate-100 hover:bg-slate-700"
              >
                Review &amp; Draft Outreach
              </button>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <ProposalReviewModal
          proposal={selected}
          gmailConnected={true}
          onClose={() => setSelected(null)}
          onUpdated={loadProposals}
        />
      )}
    </main>
  );
}

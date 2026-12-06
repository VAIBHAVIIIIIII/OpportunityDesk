"use client";

import { useState } from "react";

interface AddCompanyDialogProps {
  onQueued?: () => void;
}

export function AddCompanyDialog({ onQueued }: AddCompanyDialogProps) {
  const [companyInput, setCompanyInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!companyInput.trim()) return;

    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error ?? "Failed to queue research");
      } else {
        setMessage(`Queued research for "${companyInput}". Check back in ~30s.`);
        setCompanyInput("");
        onQueued?.();
      }
    } catch {
      setMessage("Network error while queueing research.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <label className="text-sm font-medium text-slate-200">
        Add a company to research (1 credit)
      </label>
      <div className="flex gap-2">
        <input
          type="text"
          value={companyInput}
          onChange={(e) => setCompanyInput(e.target.value)}
          placeholder="e.g. Linear or https://linear.app"
          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {loading ? "Queueing..." : "Research"}
        </button>
      </div>
      {message && <p className="text-xs text-slate-300">{message}</p>}
    </form>
  );
}

"use client";

import { useMemo, useState } from "react";
import type { Clause, Severity } from "@/lib/types";
import { ClauseCard } from "./ClauseCard";

const SEVERITY_RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

const FILTERS: { label: string; value: "all" | Severity }[] = [
  { label: "All", value: "all" },
  { label: "Critical", value: "critical" },
  { label: "High", value: "high" },
  { label: "Medium", value: "medium" },
  { label: "Low", value: "low" },
];

export function ClauseList({ clauses, jobId }: { clauses: Clause[]; jobId: string }) {
  const [filter, setFilter] = useState<"all" | Severity>("all");

  const visible = useMemo(() => {
    const filtered =
      filter === "all" ? clauses.slice() : clauses.filter((c) => c.severity === filter);
    return filtered.sort((a, b) => {
      const rankDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
      if (rankDiff !== 0) return rankDiff;
      return b.risk_score - a.risk_score;
    });
  }, [clauses, filter]);

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Clauses ({clauses.length})</h2>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => {
            const count = f.value === "all" ? clauses.length : clauses.filter((c) => c.severity === f.value).length;
            const active = filter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => setFilter(f.value)}
                className={
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-colors " +
                  (active
                    ? "bg-accent-600 text-white"
                    : "border border-ink-700 bg-ink-900 text-ink-300 hover:bg-ink-800")
                }
              >
                {f.label} <span className="ml-1 tabular-nums opacity-70">{count}</span>
              </button>
            );
          })}
        </div>
      </header>

      <div className="space-y-3">
        {visible.length === 0 ? (
          <p className="card text-center text-sm text-ink-500">
            No clauses at this severity level.
          </p>
        ) : (
          visible.map((c) => <ClauseCard key={c.id} clause={c} jobId={jobId} />)
        )}
      </div>
    </section>
  );
}

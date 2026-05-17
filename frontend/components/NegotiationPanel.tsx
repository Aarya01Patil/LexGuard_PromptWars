"use client";

import { CheckCircle2, FileEdit, OctagonAlert } from "lucide-react";
import type { NegotiationSuggestion } from "@/lib/types";

export function NegotiationPanel({ suggestion }: { suggestion: NegotiationSuggestion }) {
  return (
    <div className="mt-4 space-y-4 rounded-md border border-emerald-500/30 bg-emerald-500/5 p-4">
      <header className="flex items-center gap-2 text-emerald-300">
        <FileEdit className="h-4 w-4" />
        <h4 className="text-xs font-semibold uppercase tracking-wider">Negotiator&apos;s counter-proposal</h4>
      </header>

      <section>
        <h5 className="mb-1 text-xs font-medium text-ink-400">Suggested rewrite</h5>
        <p className="whitespace-pre-wrap rounded bg-ink-950/60 p-3 text-sm leading-relaxed text-ink-100">
          {suggestion.rewrite}
        </p>
      </section>

      {suggestion.talking_points.length > 0 && (
        <section>
          <h5 className="mb-2 text-xs font-medium text-ink-400">Talking points</h5>
          <ul className="space-y-2">
            {suggestion.talking_points.map((point, i) => (
              <li key={i} className="flex gap-2 text-sm text-ink-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {suggestion.walk_away_threshold && (
        <section className="flex gap-2 rounded border border-severity-critical/30 bg-severity-critical/5 p-3 text-sm text-ink-200">
          <OctagonAlert className="mt-0.5 h-4 w-4 shrink-0 text-severity-critical" />
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-severity-critical">
              Walk-away threshold
            </p>
            <p className="mt-1">{suggestion.walk_away_threshold}</p>
          </div>
        </section>
      )}
    </div>
  );
}

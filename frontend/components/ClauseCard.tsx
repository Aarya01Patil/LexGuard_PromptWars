"use client";

import { useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Gavel,
  Loader2,
  Scale,
  Skull,
  Sparkles,
} from "lucide-react";

import { ApiError, requestNegotiation } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Clause } from "@/lib/types";
import { RiskBadge } from "./RiskBadge";
import { NegotiationPanel } from "./NegotiationPanel";

const CLAUSE_LABEL: Record<string, string> = {
  non_compete: "Non-compete",
  arbitration: "Arbitration",
  ip_assignment: "IP assignment",
  auto_renewal: "Auto-renewal",
  termination: "Termination",
  liability: "Liability",
  data_collection: "Data collection",
  payment: "Payment",
  confidentiality: "Confidentiality",
  indemnification: "Indemnification",
  warranty: "Warranty",
  governing_law: "Governing law",
  other: "Other",
};

function ConfidencePip({ score }: { score: number }) {
  const color =
    score >= 85 ? "bg-severity-critical" :
    score >= 70 ? "bg-severity-high" :
    score >= 50 ? "bg-severity-medium" :
    "bg-ink-600";
  return (
    <span className="flex items-center gap-1 text-[10px] text-ink-500">
      <span className={cn("inline-block h-1.5 w-1.5 rounded-full", color)} />
      {Math.round(score)}% conf.
    </span>
  );
}

function SimilarityChip({ score }: { score: number }) {
  const pct = Math.round(score);
  const color =
    pct >= 80 ? "text-severity-critical" :
    pct >= 60 ? "text-severity-high" :
    pct >= 40 ? "text-severity-medium" :
    "text-ink-500";
  return (
    <span className={cn("text-[10px] tabular-nums", color)} title="Semantic similarity to benchmark">
      ~{pct}% vs benchmark
    </span>
  );
}

export function ClauseCard({ clause, jobId }: { clause: Clause; jobId: string }) {
  const [open, setOpen] = useState(clause.severity === "critical" || clause.severity === "high");
  const [negotiating, setNegotiating] = useState(false);
  const [negotiation, setNegotiation] = useState(clause.negotiation);
  const [negotiationError, setNegotiationError] = useState<string | null>(null);

  const canNegotiate = clause.severity === "high" || clause.severity === "critical";

  async function onNegotiate() {
    setNegotiating(true);
    setNegotiationError(null);
    try {
      const result = await requestNegotiation(jobId, clause.id);
      setNegotiation(result);
    } catch (err) {
      const message =
        err instanceof ApiError ? `Negotiation failed (${err.status})` : "Negotiation failed";
      setNegotiationError(message);
    } finally {
      setNegotiating(false);
    }
  }

  return (
    <article
      id={clause.id}
      className={cn(
        "card transition-shadow",
        clause.severity === "critical" && "ring-1 ring-severity-critical/40",
        clause.severity === "high" && "ring-1 ring-severity-high/30",
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-start justify-between gap-4 text-left"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <RiskBadge severity={clause.severity} />
            <span className="text-xs font-medium text-ink-300">
              {CLAUSE_LABEL[clause.type] ?? clause.type}
            </span>
            {clause.heading && (
              <span className="truncate text-xs text-ink-500">· {clause.heading}</span>
            )}
            <span className="ml-auto flex items-center gap-2 tabular-nums text-[11px] text-ink-500">
              <ConfidencePip score={clause.confidence_score ?? 50} />
              <span>risk {Math.round(clause.risk_score)}</span>
            </span>
          </div>
          <p className="mt-2 line-clamp-2 text-sm text-ink-200">{clause.rationale}</p>

          {/* Legal principles inline preview */}
          {clause.legal_principles && clause.legal_principles.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {clause.legal_principles.slice(0, 3).map((p) => (
                <span
                  key={p}
                  className="rounded bg-ink-800/80 px-1.5 py-0.5 text-[10px] text-ink-400"
                >
                  {p}
                </span>
              ))}
            </div>
          )}
        </div>
        <span className="mt-1 shrink-0 text-ink-500">
          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </span>
      </button>

      {open && (
        <div className="mt-4 space-y-4 border-t border-ink-800 pt-4">
          <section>
            <h4 className="mb-1 text-xs font-medium text-ink-400">Original clause text</h4>
            <p className="whitespace-pre-wrap rounded bg-ink-950/60 p-3 text-sm leading-relaxed text-ink-300">
              {clause.text}
            </p>
          </section>

          {/* Benchmark delta + similarity */}
          {(clause.benchmark_delta || clause.similarity_score != null) && (
            <section className="flex gap-2 text-sm text-ink-300">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium uppercase tracking-wider text-accent-400">
                    vs benchmark
                  </span>
                  {clause.similarity_score != null && (
                    <SimilarityChip score={clause.similarity_score} />
                  )}
                </div>
                {clause.benchmark_delta && (
                  <p className="mt-0.5">{clause.benchmark_delta}</p>
                )}
              </div>
            </section>
          )}

          {/* Statutory references */}
          {clause.statutory_refs && clause.statutory_refs.length > 0 && (
            <section className="flex gap-2 rounded border border-ink-800 bg-ink-950/40 p-3">
              <Scale className="mt-0.5 h-4 w-4 shrink-0 text-accent-400" />
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-accent-400">
                  Statutory context
                </p>
                <ul className="mt-1 space-y-0.5">
                  {clause.statutory_refs.map((ref) => (
                    <li key={ref} className="text-xs text-ink-300">
                      {ref}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {/* Legal principles */}
          {clause.legal_principles && clause.legal_principles.length > 0 && (
            <section className="flex gap-2 text-sm">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-ink-500" />
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
                  Legal principles
                </p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {clause.legal_principles.map((p) => (
                    <span
                      key={p}
                      className="rounded bg-ink-800 px-2 py-0.5 text-xs text-ink-300"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Devil's Advocate */}
          {clause.worst_case && (
            <section className="flex gap-2 rounded border border-severity-high/30 bg-severity-high/5 p-3 text-sm text-ink-200">
              <Skull className="mt-0.5 h-4 w-4 shrink-0 text-severity-high" />
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-severity-high">
                  Devil&apos;s Advocate — worst-case scenario
                </p>
                <p className="mt-1">{clause.worst_case}</p>
              </div>
            </section>
          )}

          {canNegotiate && !negotiation && (
            <div>
              <button
                type="button"
                onClick={onNegotiate}
                disabled={negotiating}
                className="btn-primary"
              >
                {negotiating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Drafting counter-proposal…
                  </>
                ) : (
                  <>
                    <Gavel className="mr-2 h-4 w-4" /> Draft a counter-proposal
                  </>
                )}
              </button>
              {negotiationError && (
                <p className="mt-2 text-xs text-severity-critical">{negotiationError}</p>
              )}
            </div>
          )}

          {negotiation && <NegotiationPanel suggestion={negotiation} />}
        </div>
      )}
    </article>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  DollarSign,
  Loader2,
  MapPin,
  ShieldAlert,
  Users,
} from "lucide-react";

import { AgentTrace } from "@/components/AgentTrace";
import { ClauseList } from "@/components/ClauseList";
import { RiskGauge } from "@/components/RiskGauge";
import { openStream } from "@/lib/api";
import type { AgentMessage, Clause, DocumentEntities, RiskReport } from "@/lib/types";

const DOC_TYPE_LABEL: Record<string, string> = {
  employment: "Employment agreement",
  freelance: "Freelance / contractor agreement",
  saas_tos: "SaaS terms of service",
  privacy_policy: "Privacy policy",
  rental: "Rental / lease agreement",
  vendor: "Vendor / services agreement",
  nda: "Non-disclosure agreement",
  other: "Document",
};

function EntityPill({ icon: Icon, label, items }: {
  icon: typeof Users;
  label: string;
  items: string[];
}) {
  if (!items || items.length === 0) return null;
  return (
    <div className="flex flex-col gap-1">
      <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-ink-500">
        <Icon className="h-3 w-3" /> {label}
      </span>
      <div className="flex flex-wrap gap-1">
        {items.slice(0, 5).map((item) => (
          <span key={item} className="rounded bg-ink-800/70 px-1.5 py-0.5 text-[11px] text-ink-300">
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

function EntityPanel({ entities }: { entities: DocumentEntities }) {
  const hasContent =
    entities.parties.length > 0 ||
    entities.jurisdictions.length > 0 ||
    entities.monetary_amounts.length > 0 ||
    entities.durations.length > 0 ||
    entities.key_obligations.length > 0;

  if (!hasContent) return null;

  return (
    <div className="card mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <EntityPill icon={Users} label="Parties" items={entities.parties} />
      <EntityPill icon={MapPin} label="Jurisdiction" items={entities.jurisdictions} />
      <EntityPill icon={DollarSign} label="Amounts" items={entities.monetary_amounts} />
      <EntityPill icon={Calendar} label="Durations" items={entities.durations} />
      {entities.key_obligations.length > 0 && (
        <div className="col-span-full flex flex-col gap-1">
          <span className="text-[10px] uppercase tracking-wider text-ink-500">
            Key obligation patterns
          </span>
          <div className="flex flex-wrap gap-1">
            {entities.key_obligations.map((o) => (
              <span
                key={o}
                className="rounded bg-severity-high/10 px-1.5 py-0.5 text-[11px] text-severity-high ring-1 ring-severity-high/20"
              >
                {o}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function TechStackBar({ stack }: { stack: string[] }) {
  if (!stack || stack.length === 0) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="text-[10px] uppercase tracking-wider text-ink-600">Powered by:</span>
      {stack.map((t) => (
        <span
          key={t}
          className="rounded bg-ink-900 px-2 py-0.5 text-[10px] text-ink-500 ring-1 ring-ink-800"
        >
          {t}
        </span>
      ))}
    </div>
  );
}

export default function AnalysisPage({ params }: { params: { jobId: string } }) {
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [clauses, setClauses] = useState<Map<string, Clause>>(new Map());
  const [report, setReport] = useState<RiskReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const close = openStream(params.jobId, {
      onAgentMessage: (msg) => setMessages((prev) => [...prev, msg]),
      onClauseUpdate: (clause) =>
        setClauses((prev) => {
          const next = new Map(prev);
          next.set(clause.id, clause);
          return next;
        }),
      onReportComplete: (finalReport) => {
        setReport(finalReport);
        setClauses((prev) => {
          const next = new Map(prev);
          finalReport.clauses.forEach((c) => next.set(c.id, c));
          return next;
        });
      },
      onError: (err) => setError(err.message),
    });
    return close;
  }, [params.jobId]);

  const clauseList = Array.from(clauses.values());
  const docType = report?.doc_type ?? "other";
  const overall = report?.overall_risk ?? 0;
  const isStreaming = !report && !error;

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-3">
          <Link
            href="/"
            className="mt-1 flex h-9 w-9 items-center justify-center rounded-md border border-ink-800 text-ink-400 hover:bg-ink-900 hover:text-ink-100"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-ink-500">
              <ShieldAlert className="h-3 w-3" /> LexGuard analysis
            </div>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">
              {DOC_TYPE_LABEL[docType] ?? "Document"}
            </h1>
            {report?.summary && (
              <p className="mt-2 max-w-2xl text-sm text-ink-400">{report.summary}</p>
            )}
            {isStreaming && (
              <p className="mt-2 flex items-center gap-2 text-xs text-ink-500">
                <Loader2 className="h-3 w-3 animate-spin" />
                5-agent pipeline reasoning through your document…
              </p>
            )}
            {error && (
              <p className="mt-2 text-xs text-severity-critical">Pipeline error: {error}</p>
            )}
            {report?.tech_stack && <TechStackBar stack={report.tech_stack} />}
          </div>
        </div>
        <div className="rounded-lg border border-ink-800 bg-ink-900/60 px-5 py-4">
          <RiskGauge score={overall} isCalculating={isStreaming} />
        </div>
      </header>

      {/* NLP Entity Panel */}
      {report?.document_entities && (
        <EntityPanel entities={report.document_entities} />
      )}
      {isStreaming && messages.some((m) => m.content.includes("NLP entity extraction")) && (
        <div className="card mt-4 flex items-center gap-2 text-xs text-ink-500">
          <Loader2 className="h-3 w-3 animate-spin" />
          Extracting entities from document…
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        <div>
          {clauseList.length === 0 && !error ? (
            <div className="card flex items-center gap-3 text-sm text-ink-400">
              <Loader2 className="h-4 w-4 animate-spin text-accent" />
              Parsing and segmenting your document…
            </div>
          ) : (
            <ClauseList clauses={clauseList} jobId={params.jobId} />
          )}
        </div>
        <AgentTrace messages={messages} isStreaming={isStreaming} />
      </div>
    </main>
  );
}

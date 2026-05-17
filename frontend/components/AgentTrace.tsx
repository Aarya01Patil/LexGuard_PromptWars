"use client";

import { useEffect, useRef } from "react";
import { Bot, Gavel, Library, ScanLine, Skull } from "lucide-react";

import { cn } from "@/lib/utils";
import type { AgentMessage, AgentName } from "@/lib/types";

const AGENT_META: Record<
  AgentName,
  { label: string; icon: typeof Bot; color: string; accent: string }
> = {
  extractor: {
    label: "Extractor",
    icon: ScanLine,
    color: "text-sky-300",
    accent: "bg-sky-500/15 ring-1 ring-sky-500/30",
  },
  risk_analyst: {
    label: "Risk Analyst",
    icon: Bot,
    color: "text-accent-400",
    accent: "bg-accent/15 ring-1 ring-accent/30",
  },
  devil_advocate: {
    label: "Devil's Advocate",
    icon: Skull,
    color: "text-severity-high",
    accent: "bg-severity-high/15 ring-1 ring-severity-high/30",
  },
  legal_context: {
    label: "Legal Context",
    icon: Library,
    color: "text-emerald-300",
    accent: "bg-emerald-500/15 ring-1 ring-emerald-500/30",
  },
  negotiator: {
    label: "Negotiator",
    icon: Gavel,
    color: "text-violet-300",
    accent: "bg-violet-500/15 ring-1 ring-violet-500/30",
  },
};

export function AgentTrace({
  messages,
  isStreaming,
}: {
  messages: AgentMessage[];
  isStreaming: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  return (
    <aside className="card flex h-[70vh] flex-col gap-3 lg:sticky lg:top-6">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-ink-100">Agent reasoning trace</h2>
          <p className="text-xs text-ink-500">
            5-agent pipeline · live stream
          </p>
        </div>
        {isStreaming && (
          <span className="pill animate-pulse-slow bg-accent/15 text-accent-200 ring-1 ring-accent/30">
            Live
          </span>
        )}
      </header>

      {/* Agent legend */}
      <div className="flex flex-wrap gap-1.5">
        {(Object.entries(AGENT_META) as [AgentName, (typeof AGENT_META)[AgentName]][]).map(
          ([key, meta]) => {
            const Icon = meta.icon;
            return (
              <span
                key={key}
                className={cn(
                  "flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium",
                  meta.accent,
                  meta.color,
                )}
              >
                <Icon className="h-2.5 w-2.5" />
                {meta.label}
              </span>
            );
          }
        )}
      </div>

      <div ref={scrollRef} className="flex-1 space-y-2 overflow-y-auto pr-2">
        {messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-ink-500">Waiting for the first agent…</p>
        ) : (
          messages.map((msg, i) => {
            const meta = AGENT_META[msg.agent] ?? AGENT_META.extractor;
            const Icon = meta.icon;
            return (
              <div
                key={`${msg.timestamp}-${i}`}
                className="flex animate-fade-in gap-3 rounded-md border border-ink-800 bg-ink-950/40 p-3"
              >
                <div
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                    meta.accent,
                  )}
                >
                  <Icon className={cn("h-3.5 w-3.5", meta.color)} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className={cn("text-xs font-semibold", meta.color)}>{meta.label}</span>
                    <span className="text-[10px] tabular-nums text-ink-600">
                      {new Date(msg.timestamp * 1000).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="mt-1 break-words text-xs leading-relaxed text-ink-300">
                    {msg.content}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}

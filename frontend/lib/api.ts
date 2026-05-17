import type {
  AnalyzeResponse,
  AgentMessage,
  Clause,
  NegotiationSuggestion,
  RiskReport,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:7860";

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function unwrap<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new ApiError(text || res.statusText, res.status);
  }
  return res.json() as Promise<T>;
}

export async function uploadContract(file: File): Promise<AnalyzeResponse> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_BASE}/api/analyze`, { method: "POST", body: form });
  return unwrap<AnalyzeResponse>(res);
}

export async function requestNegotiation(
  jobId: string,
  clauseId: string,
): Promise<NegotiationSuggestion> {
  const res = await fetch(
    `${API_BASE}/api/negotiate/${encodeURIComponent(clauseId)}?job_id=${encodeURIComponent(jobId)}`,
    { method: "POST" },
  );
  return unwrap<NegotiationSuggestion>(res);
}

export async function healthCheck(): Promise<{ status: string; model: string }> {
  const res = await fetch(`${API_BASE}/api/health`);
  return unwrap(res);
}

export interface StreamHandlers {
  onAgentMessage?: (msg: AgentMessage) => void;
  onClauseUpdate?: (clause: Clause) => void;
  onReportComplete?: (report: RiskReport) => void;
  onError?: (err: { message: string }) => void;
}

export function openStream(jobId: string, handlers: StreamHandlers): () => void {
  const url = `${API_BASE}/api/stream/${encodeURIComponent(jobId)}`;
  const source = new EventSource(url);

  source.addEventListener("agent_message", (event) => {
    try {
      handlers.onAgentMessage?.(JSON.parse((event as MessageEvent).data));
    } catch {
      /* ignore malformed */
    }
  });

  source.addEventListener("clause_update", (event) => {
    try {
      handlers.onClauseUpdate?.(JSON.parse((event as MessageEvent).data));
    } catch {
      /* ignore */
    }
  });

  source.addEventListener("report_complete", (event) => {
    try {
      handlers.onReportComplete?.(JSON.parse((event as MessageEvent).data));
    } catch {
      /* ignore */
    } finally {
      source.close();
    }
  });

  source.addEventListener("error", () => {
    handlers.onError?.({ message: "stream connection lost" });
    source.close();
  });

  return () => source.close();
}

export { API_BASE };

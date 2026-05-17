export type ClauseType =
  | "non_compete"
  | "arbitration"
  | "ip_assignment"
  | "auto_renewal"
  | "termination"
  | "liability"
  | "data_collection"
  | "payment"
  | "confidentiality"
  | "indemnification"
  | "warranty"
  | "governing_law"
  | "other";

export type Severity = "low" | "medium" | "high" | "critical";

export type DocType =
  | "employment"
  | "freelance"
  | "saas_tos"
  | "privacy_policy"
  | "rental"
  | "vendor"
  | "nda"
  | "other";

export type AgentName =
  | "extractor"
  | "risk_analyst"
  | "devil_advocate"
  | "legal_context"
  | "negotiator";

export interface NegotiationSuggestion {
  rewrite: string;
  talking_points: string[];
  walk_away_threshold: string | null;
}

export interface DocumentEntities {
  parties: string[];
  dates: string[];
  monetary_amounts: string[];
  durations: string[];
  jurisdictions: string[];
  key_obligations: string[];
}

export interface Clause {
  id: string;
  type: ClauseType;
  text: string;
  span: [number, number];
  heading: string | null;
  severity: Severity;
  risk_score: number;
  rationale: string;
  worst_case: string | null;
  benchmark_delta: string | null;
  negotiation: NegotiationSuggestion | null;
  // Explainable AI
  confidence_score: number;
  legal_principles: string[];
  statutory_refs: string[];
  // RAG
  similarity_score: number | null;
  // NLP
  entities: DocumentEntities | null;
}

export interface AgentMessage {
  agent: AgentName;
  clause_id: string | null;
  content: string;
  timestamp: number;
}

export interface RiskReport {
  job_id: string;
  doc_type: DocType;
  overall_risk: number;
  clauses: Clause[];
  summary: string;
  agent_trace: AgentMessage[];
  document_entities: DocumentEntities | null;
  tech_stack: string[];
}

export interface AnalyzeResponse {
  job_id: string;
  stream_url: string;
}

export interface StreamEventMap {
  agent_message: AgentMessage;
  clause_update: Clause;
  report_complete: RiskReport;
  error: { message: string };
}

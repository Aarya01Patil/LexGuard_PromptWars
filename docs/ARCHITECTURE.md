# LexGuard Architecture

## System Overview

LexGuard is a two-tier system:

- **Frontend** (Next.js 14, App Router) — static-rendered marketing page + dynamic analysis dashboard with live SSE-driven agent trace
- **Backend** (FastAPI, async) — document pipeline + multi-agent reasoning orchestrator + RAG benchmark store

```
┌──────────────────────────────────────────────────────────────┐
│                  Next.js 14 (Vercel)                         │
│  ┌──────────────┐  ┌────────────────┐  ┌──────────────────┐ │
│  │  Upload UI   │  │  Risk Report   │  │ Negotiation      │ │
│  │  (page.tsx)  │  │  Dashboard     │  │ Panel            │ │
│  └──────┬───────┘  └────────┬───────┘  └────────┬─────────┘ │
│         │                   │                    │           │
│         └───────────┬───────┴────────────────────┘           │
│                     │                                        │
│                     ▼  HTTPS multipart + SSE                 │
└─────────────────────┼────────────────────────────────────────┘
                      │
┌─────────────────────┼────────────────────────────────────────┐
│              FastAPI (HF Spaces Docker)                      │
│  ┌──────────────────▼──────────────────────────────────────┐ │
│  │  Routers:  /api/analyze  /api/stream  /api/negotiate    │ │
│  │            /api/compare  /api/health                    │ │
│  └──────────────────┬──────────────────────────────────────┘ │
│                     │                                        │
│  ┌──────────────────▼──────────────────────────────────────┐ │
│  │  Document Pipeline                                      │ │
│  │   parser.py  →  segmenter.py                            │ │
│  │   (pdf/docx)    (heading + LLM repair)                  │ │
│  └──────────────────┬──────────────────────────────────────┘ │
│                     │                                        │
│  ┌──────────────────▼──────────────────────────────────────┐ │
│  │  Multi-Agent Reasoning (Claude Opus 4.7)                │ │
│  │   ┌─────────────┐  ┌──────────────┐  ┌──────────────┐  │ │
│  │   │ Extractor   │→ │ Risk Analyst │→ │ Devil's Adv. │  │ │
│  │   └─────────────┘  └──────┬───────┘  └──────┬───────┘  │ │
│  │                           │  ┌──────────────▼───────┐  │ │
│  │                           │  │ Negotiator (lazy)    │  │ │
│  │                           │  └──────────────────────┘  │ │
│  │   Shared system prompt + doc body cached                │ │
│  └──────────────────┬──────────────────────────────────────┘ │
│                     │                                        │
│  ┌──────────────────▼──────────────────────────────────────┐ │
│  │  Retrieval (RAG benchmark store)                        │ │
│  │   ChromaDB (in-memory) + BGE-small embeddings           │ │
│  │   Seed: ~24 reference clauses, 6 contract types         │ │
│  └─────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

## Why Multi-Agent

Single-prompt approaches give comparable accuracy but produce monolithic outputs. We split reasoning across four specialized agents because:

1. **Transparency** — judges (and end users) can watch the chain of reasoning unfold rather than receiving an opaque answer
2. **Targeted prompts** — each agent has a focused system prompt that outperforms a generalist mega-prompt on its narrow task
3. **Selective expense** — Devil's Advocate runs only on `medium+` clauses; Negotiator runs on-demand. Lower latency and cost than running everything everywhere.
4. **Maps directly to suggested features** — "Adversarial legal reasoning workflows" + "Scenario-based consequence simulation" + "Negotiation recommendation systems" are three line items in the problem statement we satisfy with this design

### Agent Responsibilities

| Agent | Input | Output | When |
|---|---|---|---|
| **Extractor** | full document | `[Clause(id, type, span)]` | Always, batched |
| **Risk Analyst** | clause + benchmark refs | `severity, risk_score, rationale, benchmark_delta` | Always, per clause |
| **Devil's Advocate** | clause + risk verdict | `worst_case` 1st-person scenario | Only `severity ∈ {medium, high, critical}` |
| **Negotiator** | clause + risk verdict | `rewrite, talking_points` | On-demand via `/api/negotiate/{clause_id}` |

## Prompt Caching Strategy

All four agents share two large blocks: (a) the document body, (b) general "you are a legal-analysis agent" guidelines. These go into a **single cached system message** using Anthropic's `cache_control: {type: "ephemeral"}`.

Each agent's role-specific instructions are short (~200 tokens) and uncached. With Opus 4.7 caching, agents 2-4 read the contract at cache-hit price (~10% of normal input cost).

Verification: backend logs `cache_creation_input_tokens` on the first call and `cache_read_input_tokens` on subsequent calls in the same 5-minute window.

## Document Pipeline

```
Upload (PDF/DOCX)
    │
    ▼
Parser (parser.py)
    │  Returns: raw_text: str, page_map: list[(page_num, char_start, char_end)]
    ▼
Segmenter (segmenter.py)
    │  Heading regex (Section N, ARTICLE X, all-caps lines, numbered lists)
    │  → candidate splits
    │  LLM repair pass for ambiguous boundaries
    │  Returns: list[CandidateClause(text, span)]
    ▼
Extractor agent (batched, ~10 clauses per call)
    │  Assigns clause `type` from controlled vocabulary
    │  Filters non-substantive boilerplate
    ▼
Retrieval (retrieval.py)
    │  For each high-priority clause type, query Chroma for top-2 benchmark refs
    │  Returns benchmark context for downstream agents
    ▼
Risk Analyst (per clause, parallel)
    │  Scores severity + risk + writes plain-English rationale + benchmark_delta
    ▼
Devil's Advocate (medium+ only, parallel)
    │  1st-person worst-case scenario derived strictly from clause text
    ▼
RiskReport assembled → SSE stream complete
```

## RAG Benchmark Store

`benchmarks/seed_clauses.json` contains ~24 hand-curated reference clauses across 6 contract types (employment, freelance/IP, SaaS ToS, rental, vendor, privacy). Each entry has:

```json
{
  "id": "emp_noncompete_standard",
  "doc_type": "employment",
  "clause_type": "non_compete",
  "severity_baseline": "medium",
  "text": "Employee agrees not to work for direct competitors within a 25-mile radius for 6 months following termination, limited to the specific industry vertical of the Company's primary products at time of separation.",
  "notes": "Narrowly scoped, geographically and temporally bounded; considered enforceable in most US jurisdictions."
}
```

Loaded into Chroma (in-memory) at app startup, embedded with BGE-small. Risk Analyst's prompt receives `top_k=2` benchmarks alongside the user's clause → enables "this clause is significantly broader than the typical reference" delta reasoning.

Source for seed entries: hand-curated from the CUAD dataset (Contract Understanding Atticus Dataset) — we do NOT redistribute CUAD itself; only paraphrased reference exemplars.

## Streaming (SSE)

```
Client                            Server
  │                                  │
  │  POST /api/analyze (multipart)   │
  │ ────────────────────────────────▶│
  │                                  │  Create job_id, kick off pipeline
  │ ◀──────────────────────────────  │  202 { job_id }
  │                                  │
  │  GET /api/stream/{job_id}        │
  │ ────────────────────────────────▶│
  │                                  │
  │ ◀── event: agent_message ──────  │  Extractor done
  │ ◀── event: agent_message ──────  │  Risk Analyst (clause 1)
  │ ◀── event: agent_message ──────  │  Risk Analyst (clause 2)
  │ ◀── event: agent_message ──────  │  Devil's Advocate (clause 2)
  │           ...                    │
  │ ◀── event: report_complete ────  │  Final RiskReport JSON
  │                                  │
```

Frontend uses `EventSource` to consume the stream and render the `AgentTrace` component live.

## Deployment

### Backend (HF Spaces, Docker SDK)

`backend/README.md` carries Hugging Face frontmatter:

```yaml
---
title: LexGuard Backend
emoji: ⚖️
sdk: docker
app_port: 7860
pinned: false
---
```

Secrets (set in HF Space settings, NEVER committed):
- `ANTHROPIC_API_KEY`
- `CORS_ORIGINS` (comma-separated, includes Vercel production URL)

### Frontend (Vercel)

- Root directory: `frontend/`
- Build: `npm run build`
- Env: `NEXT_PUBLIC_API_BASE` = HF Space URL (e.g. `https://<user>-lexguard.hf.space`)

### CORS

FastAPI `CORSMiddleware` allowlists Vercel URL + `localhost:3000`. SSE requires `Access-Control-Allow-Credentials: false` and explicit origin.

## Repo Size Discipline (<1 MB)

Hard constraint per submission rules. `.gitignore` excludes:
- `node_modules/`, `.next/`, `dist/`, `.venv/`, `__pycache__/`
- `data/`, `*.pdf`, `*.docx`, `*.bin`, `*.onnx`, `*.safetensors`
- `chroma_db/` (rebuilt at startup from `seed_clauses.json`)
- `.env`, `.env.local`

Pre-submission size check:

```bash
git ls-files | xargs du -cb | tail -1   # must be < 1048576
```

Sample contracts for demo are hosted externally (GitHub Release or public Gist), linked from `docs/DEMO.md`.

## Out of Scope

- Authentication / user accounts (anonymous demo)
- Persistent storage (jobs in-memory, lost on restart)
- Jurisdiction-specific legal advice (UI disclaimers throughout)
- Multilingual contracts (English-only v1)
- Fine-tuned legal models (zero-shot Opus + RAG)

# LexGuard — AI Rights & Contract Intelligence

> **Read the contract before it reads you.** A multi-agent AI platform that exposes harmful, ambiguous, and one-sided clauses in legal agreements — and rewrites them in your favor.

[![Live Demo](https://img.shields.io/badge/demo-live-success)](#demo) [![Backend](https://img.shields.io/badge/backend-HF%20Spaces-yellow)](#deployment) [![Frontend](https://img.shields.io/badge/frontend-Vercel-black)](#deployment) [![Model](https://img.shields.io/badge/LLM-Claude%20Opus%204.7-blueviolet)](#architecture)

---

## The Problem

People sign legally binding agreements every day — employment contracts, vendor terms, rentals, ToS, privacy policies — without understanding what they're agreeing to. Hidden in dense legalese: restrictive non-competes, broad IP transfers, auto-renewals, one-sided arbitration, excessive data collection, and unlimited liability clauses.

Existing tools summarize. **LexGuard reasons.**

## What LexGuard Does

Upload any contract → in under a minute you get:

1. **Clause-by-clause risk breakdown** with severity scores (low / medium / high / critical)
2. **Plain-English explanations** of what each risky clause actually means for *you*
3. **Worst-case scenario simulation** — a Devil's Advocate agent walks through how each clause could bite you
4. **Negotiation rewrites + talking points** for high-risk clauses
5. **Benchmark comparison** against standard-of-market reference clauses (RAG)
6. **Live multi-agent reasoning trace** — watch four specialized agents debate your document

## Demo

- **Live app:** _(deploying — see `docs/DEMO.md`)_
- **Walkthrough video:** _(Loom link — see `docs/DEMO.md`)_
- **Sample contracts to try:** linked in `docs/DEMO.md`

## Architecture (TL;DR)

```
Next.js 14 (Vercel)  ──HTTPS+SSE──▶  FastAPI (HF Spaces Docker)
                                          │
                                          ├─ Parser (pdfplumber / python-docx)
                                          ├─ Segmenter (heading + LLM)
                                          ├─ 4-Agent Reasoning Pipeline
                                          │   • Extractor
                                          │   • Risk Analyst
                                          │   • Devil's Advocate
                                          │   • Negotiator
                                          └─ RAG benchmark store (ChromaDB + BGE)
                                          
                                  All agents: Claude Opus 4.7 + prompt caching
```

Full details: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)

## Run Locally

### Option A — Docker Compose (backend only) + local frontend

```bash
# 1. Backend in Docker
cp .env.example .env                # add ANTHROPIC_API_KEY
docker compose up --build           # serves on http://localhost:7860

# 2. Frontend (separate terminal)
cd frontend
cp .env.example .env.local          # NEXT_PUBLIC_API_BASE already defaults correctly
npm install
npm run dev                         # serves on http://localhost:3000
```

### Option B — Both native

```bash
# Backend
cd backend
cp .env.example .env                # add ANTHROPIC_API_KEY
pip install -e .
uvicorn app.main:app --reload --port 7860

# Frontend (separate terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000 and upload a contract.

### Quick smoke test

```bash
curl http://localhost:7860/api/health
# {"status":"ok","version":"0.1.0","model":"claude-opus-4-7"}
```

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Reasoning LLM | Claude Opus 4.7 | Best legal reasoning; prompt caching cuts cost ~75% on multi-agent passes |
| Embeddings | BGE-small (open) | Fast, free, good semantic retrieval |
| Vector store | ChromaDB | In-memory, zero-config |
| Backend | FastAPI + SSE | Async, streaming-friendly |
| Frontend | Next.js 14 (App Router) | Server components, easy Vercel deploy |
| Doc parsing | pdfplumber, python-docx | Robust, pure-Python |

## Disclaimer

LexGuard is an awareness and decision-support tool. It does **not** provide legal advice and is **not** a substitute for a qualified attorney. Outputs are AI-generated and may contain errors.

## License

MIT

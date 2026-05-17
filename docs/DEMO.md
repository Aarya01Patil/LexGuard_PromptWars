# LexGuard — Live Demo

## URLs

- **Frontend (Vercel):** _to be added after deploy_
- **Backend (Hugging Face Spaces):** _to be added after deploy_
- **Walkthrough video (Loom):** _to be added after recording_

## Sample Contracts (try these)

Download any of these to upload via the LexGuard UI. They cover a range of contract types so you can see how the multi-agent pipeline handles different risk profiles.

> _Sample contract files are intentionally **not** committed to keep the repo under the 1 MB hackathon limit. They are hosted as a GitHub Release attachment — links populated post-release._

1. **Employment offer letter w/ aggressive non-compete** — `samples/employment_aggressive.pdf`
   - Expected highlights: 18-month nationwide non-compete (critical), broad IP assignment including prior inventions (high), at-will termination with 0-day notice (medium)
2. **SaaS Terms of Service (consumer)** — `samples/saas_tos.pdf`
   - Expected highlights: forced arbitration with class-action waiver (high), unlimited liability cap of $50 (critical), broad data sharing with "partners" (high), auto-renewal w/ 90-day cancellation window (medium)
3. **Freelance design agreement** — `samples/freelance_ip.pdf`
   - Expected highlights: work-for-hire with full moral rights transfer (high), exclusive-use clause preventing portfolio display (medium), 60-day payment terms (medium)

## What to Look For

When you upload a contract, you'll see:

1. The **AgentTrace panel** on the right streams a live view of the four agents reasoning through the document
2. The **DocumentViewer** in the center highlights risky spans in the original text — color-coded by severity
3. Each **ClauseCard** is expandable to reveal the Risk Analyst's plain-English rationale + the Devil's Advocate's worst-case scenario
4. Click **"Negotiate this"** on any high-severity clause to invoke the Negotiator agent on-demand → returns a rewritten clause + talking points

## Reproducibility

To run against your own contracts locally, follow the "Run Locally" section in the [root README](../README.md). You'll need an Anthropic API key.

## Privacy Note

Uploaded documents are processed in-memory and discarded when the job completes. No persistent storage. The demo backend logs no document content — only token counts and timings.

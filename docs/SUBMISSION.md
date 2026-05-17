# Submission Checklist

Use this file as the final pre-flight before pushing to GitHub and submitting the form.

## 1. Repo hygiene

```bash
# From project root
find . -type f \
  -not -path './node_modules/*' \
  -not -path './.venv/*' \
  -not -path './.next/*' \
  -not -path './.claude/*' \
  -not -path './__pycache__/*' \
  -not -name '*.pyc' \
  -printf '%s\n' | awk '{s+=$1} END {printf "Repo size: %d bytes (%.1f KB) — limit 1048576\n", s, s/1024}'
```

Expected: well under 1 MB. Current scaffold is ~135 KB.

## 2. Initialize the GitHub repo (single branch, public)

```bash
# Create a NEW empty public repo on GitHub first (do NOT init with README/license)
git init
git add .
git status            # verify nothing under data/, node_modules/, .venv/, .claude/ is staged
git commit -m "LexGuard: initial submission"
git branch -M main
git remote add origin https://github.com/<you>/lexguard.git
git push -u origin main

# Verify only `main` exists
git branch -a
```

## 3. Verify NO secrets committed

```bash
git log -p | grep -iE "sk-ant-|ANTHROPIC_API_KEY=sk" && echo "LEAK!" || echo "clean"
```

Expected: `clean`.

## 4. Deploy

### Backend on Hugging Face Spaces

1. Create a new Space → "Docker" SDK → public.
2. Push (or sync from GitHub) the `backend/` directory contents to the Space repo's root. The `backend/README.md` already carries the HF frontmatter.
3. Add Space secret: `ANTHROPIC_API_KEY`.
4. Wait for the Space to build. First build ~3-5 min; sentence-transformers downloads BGE-small (~130 MB) into HF's cache layer.
5. Smoke test:
   ```bash
   curl https://<user>-lexguard.hf.space/api/health
   ```

### Frontend on Vercel

1. "Add New Project" → import the GitHub repo.
2. Root directory: `frontend/`.
3. Framework: Next.js (auto-detected).
4. Env: `NEXT_PUBLIC_API_BASE` = the HF Space URL from above.
5. Deploy. Vercel auto-builds on every `main` push.

### Wire CORS

In the HF Space's secrets, set:

```
CORS_ORIGINS=https://<your-vercel-url>.vercel.app,http://localhost:3000
```

Restart the Space (or re-deploy) so the env var takes effect.

## 5. End-to-end smoke test (deployed)

1. Open the Vercel URL in an incognito browser
2. Upload one of the sample contracts referenced in `docs/DEMO.md`
3. Verify:
   - Agent trace populates in real time on the right
   - Clauses appear in the left column as Risk Analyst completes them
   - At least one clause is `high` or `critical`
   - Clicking "Draft a counter-proposal" returns a Negotiator rewrite + talking points
   - Overall risk gauge updates when the final report arrives
4. Open backend logs in the HF Space → confirm `cache_read_input_tokens > 0` on at least one log line (proves prompt caching is working)

## 6. Record the demo

- 90-second Loom walking through: upload → live agent trace → expand a critical clause → click Negotiate.
- Paste Loom link in `docs/DEMO.md` and `README.md`.

## 7. Update DEMO.md with final URLs

Replace placeholders in `docs/DEMO.md` with:
- Live Vercel URL
- Hugging Face Space URL
- Loom video link
- Direct links to sample contract files (GitHub Release asset URLs)

Commit + push.

## 8. Submit

Paste the GitHub repo URL into the submission form.

You have **2 submission attempts**. Use the first when steps 1-7 are all green. Hold the second in reserve for any post-submission hotfix.

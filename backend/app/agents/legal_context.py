"""Legal Context agent: adds statutory grounding to high/critical clauses."""

from __future__ import annotations

import logging
from typing import ClassVar

from app.agents.base import BaseAgent
from app.schemas import AgentName, Clause

logger = logging.getLogger(__name__)


class LegalContextAgent(BaseAgent):
    name: ClassVar[AgentName] = "legal_context"
    prompt_file: ClassVar[str] = "legal_context"

    async def run(self, clause: Clause) -> Clause:
        user_prompt = (
            f"Clause type: {clause.type}\n"
            f"Severity: {clause.severity}\n\n"
            f"<clause>\n{clause.text}\n</clause>\n\n"
            "Provide the legal context JSON as described in your role instructions."
        )

        response = await self._call(
            user_prompt,
            max_tokens=500,
            temperature=0.1,
            clause_id=clause.id,
            log_label=f"type={clause.type} sev={clause.severity}",
        )

        try:
            data = response.extract_json()
        except ValueError as exc:
            logger.warning("legal_context parse failure for %s: %s", clause.id, exc)
            return clause

        # Merge statutory refs into clause (additive — risk analyst may have caught some)
        new_refs = [str(r) for r in data.get("applicable_laws", []) if r]
        existing = set(clause.statutory_refs)
        for ref in new_refs:
            short = ref.split(",")[0].strip()
            if short not in existing:
                clause.statutory_refs.append(ref)
                existing.add(short)

        doctrine = str(data.get("legal_doctrine", "") or "").strip()
        if doctrine and doctrine not in clause.legal_principles:
            clause.legal_principles.insert(0, doctrine)

        # Build a rich emit message for the trace
        ctx_summary = str(data.get("context_summary", "") or "").strip()
        enforceability = str(data.get("enforceability_note", "") or "").strip()
        action = str(data.get("reader_action", "") or "").strip()
        violates = str(data.get("potentially_violates", "") or "").strip()

        parts = []
        if ctx_summary:
            parts.append(ctx_summary)
        if violates and violates.lower() not in ("null", "none", ""):
            parts.append(f"⚠ Potential violation: {violates}")
        if enforceability:
            parts.append(f"Enforceability: {enforceability}")
        if action:
            parts.append(f"Recommended action: {action}")

        self._emit_message("\n\n".join(parts) or "Legal context retrieved.", clause_id=clause.id)
        return clause

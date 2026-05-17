"""Negotiator agent: produces counter-proposal text + talking points for a flagged clause."""

from __future__ import annotations

import logging
from typing import ClassVar

from app.agents.base import BaseAgent
from app.schemas import AgentName, Clause, NegotiationSuggestion

logger = logging.getLogger(__name__)


class NegotiatorAgent(BaseAgent):
    name: ClassVar[AgentName] = "negotiator"
    prompt_file: ClassVar[str] = "negotiator"

    async def run(self, clause: Clause) -> NegotiationSuggestion:
        user_prompt = _format_prompt(clause)
        response = await self._call(
            user_prompt,
            max_tokens=900,
            temperature=0.3,
            clause_id=clause.id,
            log_label=f"severity={clause.severity}",
        )

        try:
            data = response.extract_json()
        except ValueError as exc:
            logger.warning("negotiator parse failure for %s: %s", clause.id, exc)
            return NegotiationSuggestion(
                rewrite="(could not generate a rewrite — please retry)",
                talking_points=[],
                walk_away_threshold=None,
            )

        rewrite = str(data.get("rewrite", "")).strip()
        points = data.get("talking_points", []) or []
        if isinstance(points, list):
            talking_points = [str(p).strip() for p in points if str(p).strip()]
        else:
            talking_points = []

        threshold_raw = data.get("walk_away_threshold")
        threshold = (
            str(threshold_raw).strip()
            if threshold_raw and str(threshold_raw).strip().lower() not in {"null", "none", ""}
            else None
        )

        suggestion = NegotiationSuggestion(
            rewrite=rewrite,
            talking_points=talking_points,
            walk_away_threshold=threshold,
        )
        self._emit_message(
            f"[Counter-proposal drafted, {len(talking_points)} talking point(s)]",
            clause_id=clause.id,
        )
        return suggestion


def _format_prompt(clause: Clause) -> str:
    return (
        f"Clause type: {clause.type}\n"
        f"Severity: {clause.severity}\n"
        f"Risk Analyst's rationale: {clause.rationale}\n\n"
        f"<original_clause>\n{clause.text}\n</original_clause>\n\n"
        "Now produce the JSON counter-proposal described in your role instructions."
    )

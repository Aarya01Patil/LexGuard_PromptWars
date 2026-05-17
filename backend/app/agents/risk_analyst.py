"""Risk Analyst agent: scores a single clause with optional benchmark context."""

from __future__ import annotations

import logging
from typing import ClassVar

from app.agents.base import BaseAgent
from app.schemas import AgentName, BenchmarkMatch, Clause, SEVERITY_RANK, Severity

logger = logging.getLogger(__name__)

_ALLOWED_SEVERITY: set[str] = {"low", "medium", "high", "critical"}


class RiskAnalystAgent(BaseAgent):
    name: ClassVar[AgentName] = "risk_analyst"
    prompt_file: ClassVar[str] = "risk"

    async def run(self, clause: Clause, benchmark_matches: list[BenchmarkMatch]) -> Clause:
        user_prompt = _format_prompt(clause, benchmark_matches)
        response = await self._call(
            user_prompt,
            max_tokens=700,
            temperature=0.1,
            clause_id=clause.id,
            log_label=f"type={clause.type}",
        )

        try:
            data = response.extract_json()
        except ValueError as exc:
            logger.warning("risk_analyst parse failure for %s: %s", clause.id, exc)
            clause.severity = "low"
            clause.risk_score = 10.0
            clause.rationale = "Risk analysis could not be parsed; defaulting to low."
            return clause

        severity_raw = data.get("severity")
        severity: Severity = severity_raw if severity_raw in _ALLOWED_SEVERITY else "low"

        score_raw = data.get("risk_score", 0)
        try:
            score = float(score_raw)
        except (TypeError, ValueError):
            score = 0.0
        score = max(0.0, min(100.0, score))
        score = _enforce_severity_band(score, severity)

        clause.severity = severity
        clause.risk_score = score
        clause.rationale = str(data.get("rationale", "")).strip()
        clause.benchmark_delta = str(data.get("benchmark_delta", "") or "").strip() or None

        # Explainable AI fields
        try:
            clause.confidence_score = float(data.get("confidence_score", 50))
        except (TypeError, ValueError):
            clause.confidence_score = 50.0

        raw_principles = data.get("legal_principles", [])
        clause.legal_principles = [str(p) for p in raw_principles if p][:3]

        raw_refs = data.get("statutory_refs", [])
        clause.statutory_refs = [str(r) for r in raw_refs if r][:4]

        # RAG similarity score
        if benchmark_matches:
            clause.similarity_score = round(max(m.similarity for m in benchmark_matches) * 100, 1)

        self._emit_message(
            f"[{severity.upper()} · {clause.type} · conf {int(clause.confidence_score)}%] {clause.rationale}",
            clause_id=clause.id,
        )
        return clause


def _enforce_severity_band(score: float, severity: Severity) -> float:
    bands = {
        "low": (0.0, 30.0),
        "medium": (31.0, 55.0),
        "high": (56.0, 80.0),
        "critical": (81.0, 100.0),
    }
    lo, hi = bands[severity]
    return max(lo, min(hi, score))


def _format_prompt(clause: Clause, matches: list[BenchmarkMatch]) -> str:
    parts = [
        f"Clause type: {clause.type}",
        f"Clause heading: {clause.heading or '(none)'}",
        "",
        "<clause>",
        clause.text,
        "</clause>",
        "",
    ]
    if matches:
        parts.append("Benchmark reference clauses of the same type (standard-of-market):")
        for i, m in enumerate(matches, start=1):
            b = m.ref
            sim_pct = round(m.similarity * 100, 1)
            parts.append(
                f"--- Benchmark {i} (severity baseline: {b.severity_baseline}, "
                f"semantic similarity: {sim_pct}%) ---"
            )
            parts.append(b.text)
            if b.notes:
                parts.append(f"Notes: {b.notes}")
            parts.append("")
    else:
        parts.append("No benchmark references are available for this clause type.")
    parts.append("Now produce the JSON verdict described in your role instructions.")
    return "\n".join(parts)


__all__ = ["RiskAnalystAgent", "SEVERITY_RANK"]

from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException, Query

from app.agents.negotiator import NegotiatorAgent
from app.schemas import NegotiationSuggestion
from app.services import jobs

logger = logging.getLogger(__name__)
router = APIRouter(tags=["negotiate"])


@router.post("/negotiate/{clause_id}", response_model=NegotiationSuggestion)
async def negotiate(clause_id: str, job_id: str = Query(...)) -> NegotiationSuggestion:
    job = jobs.store().get(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="job not found")
    if job.report is None:
        raise HTTPException(
            status_code=409,
            detail="analysis still running — wait for report_complete before requesting negotiation",
        )

    clause = next((c for c in job.report.clauses if c.id == clause_id), None)
    if clause is None:
        raise HTTPException(status_code=404, detail="clause not found in this job")

    if clause.negotiation is not None:
        return clause.negotiation

    agent = NegotiatorAgent(document=clause.text)
    suggestion = await agent.run(clause)
    clause.negotiation = suggestion
    logger.info("negotiation generated job=%s clause=%s", job_id, clause_id)
    return suggestion

from __future__ import annotations

import asyncio
import logging

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.schemas import AnalyzeResponse
from app.services import jobs
from app.services.orchestrator import run_analysis
from app.services.parser import EmptyDocument, UnsupportedFormat

logger = logging.getLogger(__name__)
router = APIRouter(tags=["analyze"])

MAX_UPLOAD_BYTES = 10 * 1024 * 1024


@router.post("/analyze", response_model=AnalyzeResponse, status_code=202)
async def analyze(file: UploadFile = File(...)) -> AnalyzeResponse:
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Empty upload")
    if len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds 10 MB limit")

    filename = file.filename or "document"

    try:
        from app.services.parser import parse

        parse(filename, raw)
    except UnsupportedFormat as exc:
        raise HTTPException(status_code=415, detail=str(exc))
    except EmptyDocument as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    job = jobs.store().create(filename=filename)
    asyncio.create_task(run_analysis(job, filename, raw))

    logger.info("created job=%s filename=%s bytes=%d", job.id, filename, len(raw))
    return AnalyzeResponse(job_id=job.id, stream_url=f"/api/stream/{job.id}")

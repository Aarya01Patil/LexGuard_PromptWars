from __future__ import annotations

from pydantic import BaseModel, Field

from fastapi import APIRouter

from app.schemas import BenchmarkRef, ClauseType
from app.services import retrieval

router = APIRouter(tags=["compare"])


class CompareRequest(BaseModel):
    clause_text: str = Field(..., min_length=20, max_length=8000)
    clause_type: ClauseType
    k: int = Field(default=2, ge=1, le=5)


class CompareResponse(BaseModel):
    benchmarks: list[BenchmarkRef]


@router.post("/compare", response_model=CompareResponse)
def compare(payload: CompareRequest) -> CompareResponse:
    benchmarks = retrieval.fetch_benchmarks_by_text(
        payload.clause_text, payload.clause_type, k=payload.k
    )
    return CompareResponse(benchmarks=benchmarks)

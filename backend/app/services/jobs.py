"""In-memory job registry + async event bus for streaming agent output.

Jobs live only for the duration of the process. This is intentional for the hackathon —
no persistent storage means no privacy footprint and no infra to manage. Restarting the
backend wipes all jobs.
"""

from __future__ import annotations

import asyncio
import logging
import time
import uuid
from dataclasses import dataclass, field
from typing import Any, Literal

from app.schemas import AgentMessage, Clause, RiskReport

logger = logging.getLogger(__name__)

JobStatus = Literal["pending", "running", "complete", "error"]

SENTINEL = object()


@dataclass
class StreamEvent:
    type: Literal["agent_message", "clause_update", "report_complete", "error"]
    data: Any


@dataclass
class Job:
    id: str
    filename: str
    created_at: float = field(default_factory=time.time)
    status: JobStatus = "pending"
    error: str | None = None
    report: RiskReport | None = None
    queue: asyncio.Queue[StreamEvent | object] = field(default_factory=asyncio.Queue)
    finished: asyncio.Event = field(default_factory=asyncio.Event)

    def emit_agent_message(self, message: AgentMessage) -> None:
        self.queue.put_nowait(StreamEvent(type="agent_message", data=message))

    def emit_clause_update(self, clause: Clause) -> None:
        self.queue.put_nowait(StreamEvent(type="clause_update", data=clause))

    def complete(self, report: RiskReport) -> None:
        self.report = report
        self.status = "complete"
        self.queue.put_nowait(StreamEvent(type="report_complete", data=report))
        self.queue.put_nowait(SENTINEL)
        self.finished.set()

    def fail(self, message: str) -> None:
        self.error = message
        self.status = "error"
        self.queue.put_nowait(StreamEvent(type="error", data={"message": message}))
        self.queue.put_nowait(SENTINEL)
        self.finished.set()


class JobStore:
    def __init__(self, *, ttl_seconds: int = 60 * 30) -> None:
        self._jobs: dict[str, Job] = {}
        self._ttl = ttl_seconds
        self._lock = asyncio.Lock()

    def create(self, filename: str) -> Job:
        job_id = f"j_{uuid.uuid4().hex[:12]}"
        job = Job(id=job_id, filename=filename, status="running")
        self._jobs[job_id] = job
        self._gc()
        return job

    def get(self, job_id: str) -> Job | None:
        return self._jobs.get(job_id)

    def _gc(self) -> None:
        now = time.time()
        stale = [
            jid
            for jid, job in self._jobs.items()
            if job.finished.is_set() and (now - job.created_at) > self._ttl
        ]
        for jid in stale:
            self._jobs.pop(jid, None)
        if stale:
            logger.debug("garbage-collected %d expired jobs", len(stale))


_store: JobStore | None = None


def store() -> JobStore:
    global _store
    if _store is None:
        _store = JobStore()
    return _store

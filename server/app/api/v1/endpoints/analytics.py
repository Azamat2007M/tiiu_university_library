from datetime import date, datetime, timedelta, timezone
from typing import Dict, Set
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.api.deps import get_db
from app.models.analytics import DailyVisitor

router = APIRouter()

ACTIVE_SESSIONS: Dict[str, datetime] = {}
DAILY_SEEN_SESSIONS: Dict[date, Set[str]] = {}
ONLINE_TTL = timedelta(minutes=2)


def prune_active_sessions(now: datetime) -> None:
    expired = [sid for sid, ts in ACTIVE_SESSIONS.items() if now - ts > ONLINE_TTL]
    for sid in expired:
        del ACTIVE_SESSIONS[sid]


class HeartbeatRequest(BaseModel):
    session_id: str


@router.post("/heartbeat")
async def heartbeat(payload: HeartbeatRequest, db: AsyncSession = Depends(get_db)):
    session_id = payload.session_id.strip()
    if not session_id:
        return {"status": "ignored", "online_now": len(ACTIVE_SESSIONS)}

    now = datetime.now(timezone.utc)
    prune_active_sessions(now)
    ACTIVE_SESSIONS[session_id] = now

    today = now.date()
    stale_dates = [d for d in DAILY_SEEN_SESSIONS if d != today]
    for d in stale_dates:
        del DAILY_SEEN_SESSIONS[d]

    seen_today = DAILY_SEEN_SESSIONS.setdefault(today, set())
    if session_id not in seen_today:
        seen_today.add(session_id)
        try:
            result = await db.execute(select(DailyVisitor).where(DailyVisitor.date == today))
            row = result.scalar_one_or_none()
            if row:
                row.unique_visitors += 1
            else:
                db.add(DailyVisitor(date=today, unique_visitors=1))
            await db.commit()
        except IntegrityError:
            await db.rollback()
            result = await db.execute(select(DailyVisitor).where(DailyVisitor.date == today))
            row = result.scalar_one_or_none()
            if row:
                row.unique_visitors += 1
                await db.commit()

    return {"status": "ok", "online_now": len(ACTIVE_SESSIONS)}

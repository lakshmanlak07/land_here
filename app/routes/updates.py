"""Rule updates and anonymous funnel counts.

GET /updates serves app/data/rule_updates.json: short notices about official
rule changes, shipped with a backend deploy instead of an app release. Each
entry must cite an https official source; anything else is dropped, never
served. Ship it empty rather than with unverified notices.

POST /events counts allow-listed product events (paywall views, Pro gate taps)
with no user, IP or device data.
"""

import json
import logging
from datetime import date
from functools import lru_cache
from pathlib import Path

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.rate_limit import rate_limiter
from app.models.app_event import AppEvent

router = APIRouter(tags=["updates"])
logger = logging.getLogger("landhere.updates")

_FILE = Path(__file__).resolve().parent.parent / "data" / "rule_updates.json"
_updates_limit = rate_limiter("updates", limit=60, window_seconds=60)
_events_limit = rate_limiter("events", limit=60, window_seconds=60)

# Surfaces that open the paywall. A new gate in the app must be added here.
PRO_FEATURES = {"vault", "calendar", "checklist-pdf", "path-pdf", "account-copy", "university", "rankings", "direct"}
EVENTS = {f"paywall_view:{f}" for f in PRO_FEATURES} | {f"purchase_start:{f}" for f in PRO_FEATURES}


def _valid(u: object) -> bool:
    if not isinstance(u, dict):
        return False
    try:
        date.fromisoformat(u["date"])
    except (KeyError, TypeError, ValueError):
        return False
    return (
        isinstance(u.get("id"), str) and 0 < len(u["id"]) <= 60
        and isinstance(u.get("title"), str) and 0 < len(u["title"]) <= 120
        and isinstance(u.get("body"), str) and 0 < len(u["body"]) <= 600
        and isinstance(u.get("source"), str) and u["source"].startswith("https://")
        and all(isinstance(c, str) for c in u.get("corridors", []))
    )


@lru_cache(maxsize=1)
def load_updates() -> list[dict]:
    try:
        raw = json.loads(_FILE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        logger.error("rule_updates.json unreadable; serving no updates")
        return []
    good = [u for u in raw if _valid(u)] if isinstance(raw, list) else []
    if isinstance(raw, list) and len(good) != len(raw):
        logger.error("dropped %d invalid rule updates", len(raw) - len(good))
    return sorted(good, key=lambda u: u["date"], reverse=True)


@router.get("/updates", dependencies=[Depends(_updates_limit)])
def updates(response: Response, corridor: str | None = None):
    response.headers["Cache-Control"] = "public, max-age=900"
    items = load_updates()
    if corridor:
        items = [u for u in items if not u.get("corridors") or corridor.upper() in u["corridors"]]
    return items


class EventIn(BaseModel):
    name: str = Field(max_length=60)


@router.post("/events", status_code=204, dependencies=[Depends(_events_limit)])
def record_event(body: EventIn, db: Session = Depends(get_db)):
    # Unknown names are accepted and ignored, so an older app never sees errors.
    if body.name in EVENTS:
        db.add(AppEvent(name=body.name))
        db.commit()
    return Response(status_code=204)

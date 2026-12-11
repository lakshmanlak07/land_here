"""Partner links (see app/core/partners.py). Public: no account needed, and the
redirect records only partner, placement and time."""

import re

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.partners import active_partners, partner_urls
from app.core.rate_limit import rate_limiter
from app.models.partner_click import PartnerClick

router = APIRouter(prefix="/partners", tags=["partners"])

_list_limit = rate_limiter("partners_list", limit=60, window_seconds=60)
_go_limit = rate_limiter("partners_go", limit=30, window_seconds=60)
_PLACEMENT = re.compile(r"^[a-z][a-z-]{0,39}$")


@router.get("", dependencies=[Depends(_list_limit)])
def list_partners(placement: str = Query(pattern=_PLACEMENT.pattern)):
    return active_partners(placement)


@router.get("/{partner_id}/go", dependencies=[Depends(_go_limit)])
def go(partner_id: str, placement: str = Query("other", pattern=_PLACEMENT.pattern), db: Session = Depends(get_db)):
    url = partner_urls().get(partner_id)
    if url is None:
        raise HTTPException(status_code=404, detail="Unknown partner.")
    db.add(PartnerClick(partner_id=partner_id, placement=placement))
    db.commit()
    # Only URLs from server config are ever redirected to: never one from the request.
    return RedirectResponse(url, status_code=302)

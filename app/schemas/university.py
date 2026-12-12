import uuid
from typing import Annotated

from pydantic import BaseModel, BeforeValidator

from app.core.url_normalise import normalise_official_url

# Rows ingested before the normaliser hold bare hosts ("www.mit.edu/") that the
# app cannot open; normalise on the way out too, so no re-ingest is needed.
OfficialUrl = Annotated[str | None, BeforeValidator(normalise_official_url)]


class UniversityListItem(BaseModel):
    """Summary row for the ranked list."""
    id: uuid.UUID
    name: str
    state: str | None
    landhere_score: float | None
    tuition_out_of_state: int | None
    avg_net_price: int | None
    median_earnings_10yr: int | None

    model_config = {"from_attributes": True}


class UniversityDetail(BaseModel):
    """Full detail incl. score breakdown + underlying raw numbers."""
    id: uuid.UUID
    name: str
    state: str | None
    official_url: OfficialUrl

    landhere_score: float | None
    research_score: float | None
    outcomes_score: float | None

    avg_net_price: int | None
    tuition_out_of_state: int | None
    median_earnings_10yr: int | None
    completion_rate: float | None
    citations_total: int | None
    works_count: int | None

    # Share of undergrads who are non-resident aliens (Scorecard UGDS_NRA),
    # a fraction 0–1. Surfaced as an "International students" stat.
    intl_student_pct: float | None

    model_config = {"from_attributes": True}

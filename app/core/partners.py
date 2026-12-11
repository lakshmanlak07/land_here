"""Partner (affiliate) links, shown in the app as clearly labelled cards.

The catalogue below is fixed in code (names and wording are reviewed like any
other content), but each partner only appears once its tracking URL is set in
PARTNER_LINKS, a JSON object of {"partner_id": "https://..."}. So joining or
leaving a programme, or changing a link, needs no app release, and nothing is
shown for a programme you have not joined.

Wording rule: say what the service is, never that it is the best or cheapest,
and always tell the student to compare. Partner cards sit apart from the
official-source content and carry a "we may earn a fee" label in the app.
"""

import json
import logging

from app.core.config import settings

logger = logging.getLogger("landhere.partners")

CATALOGUE: list[dict] = [
    {
        "id": "wise",
        "name": "Wise",
        "placements": ["money"],
        "blurb": "International money transfers, for example from India for fees and rent. "
        "Compare its fee and exchange rate with your bank before you send.",
    },
    {
        "id": "mpower",
        "name": "MPOWER Financing",
        "placements": ["money", "loans"],
        "blurb": "Education loans for international students at eligible universities in the US and Canada. "
        "Compare rates and terms with other lenders before you borrow.",
    },
    {
        "id": "sprintax",
        "name": "Sprintax",
        "placements": ["tax"],
        "blurb": "Tax-return software for nonresidents (Form 8843, 1040-NR). "
        "Check first whether your university gives you free access.",
    },
    {
        "id": "amber",
        "name": "amber",
        "placements": ["housing"],
        "blurb": "Student accommodation listings and booking. "
        "Read the lease and cancellation terms, and check the place is real, before you pay anything.",
    },
    {
        "id": "novacredit",
        "name": "Nova Credit",
        "placements": ["credit"],
        "blurb": "Lets some newcomers use a credit report from their home country when applying with partner US lenders. "
        "Supported countries and products vary.",
    },
    {
        "id": "campussims",
        "name": "campusSIMS",
        "placements": ["phone"],
        "blurb": "Ships a US SIM card before you travel so you have a number on arrival. "
        "Compare plans with carriers near campus.",
    },
    {
        "id": "forex",
        "name": "Student forex card",
        "placements": ["money"],
        "blurb": "Prepaid forex card for spending abroad from India. "
        "Compare markup, ATM fees and reload charges first.",
    },
]


def partner_urls() -> dict[str, str]:
    """{id: url} for catalogue partners with a valid https link. Bad config is
    logged and skipped, never served."""
    if not settings.PARTNER_LINKS.strip():
        return {}
    try:
        raw = json.loads(settings.PARTNER_LINKS)
    except ValueError:
        logger.error("PARTNER_LINKS is not valid JSON; no partner links shown")
        return {}
    known = {p["id"] for p in CATALOGUE}
    return {
        k: v
        for k, v in (raw.items() if isinstance(raw, dict) else [])
        if k in known and isinstance(v, str) and v.startswith("https://") and len(v) <= 2000
    }


def active_partners(placement: str) -> list[dict]:
    urls = partner_urls()
    return [
        {"id": p["id"], "name": p["name"], "blurb": p["blurb"]}
        for p in CATALOGUE
        if p["id"] in urls and placement in p["placements"]
    ]

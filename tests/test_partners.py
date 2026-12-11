"""Partner links: hidden until configured, https only, redirect only to configured URLs, anonymous click counts."""

import json

import pytest

from app.core.config import settings
from app.models.partner_click import PartnerClick
from tests.conftest import TestingSessionLocal


@pytest.fixture
def links(monkeypatch):
    def set_(value):
        monkeypatch.setattr(settings, "PARTNER_LINKS", value if isinstance(value, str) else json.dumps(value))
    return set_


def test_nothing_shown_until_configured(client, links):
    links("")
    assert client.get("/partners", params={"placement": "money"}).json() == []
    assert client.get("/partners/wise/go", follow_redirects=False).status_code == 404


def test_only_known_https_partners_are_listed_for_their_placement(client, links):
    links({"wise": "https://wise.example/ref", "mpower": "http://insecure.example", "evil": "https://evil.example"})
    money = client.get("/partners", params={"placement": "money"}).json()
    assert [p["id"] for p in money] == ["wise"]
    assert "url" not in money[0]
    assert client.get("/partners", params={"placement": "tax"}).json() == []
    links("not json")
    assert client.get("/partners", params={"placement": "money"}).json() == []


def test_go_redirects_to_configured_url_and_counts_anonymously(client, links):
    links({"sprintax": "https://sprintax.example/ref?x=1"})
    db = TestingSessionLocal()
    try:
        before = db.query(PartnerClick).filter(PartnerClick.partner_id == "sprintax").count()
    finally:
        db.close()
    r = client.get("/partners/sprintax/go", params={"placement": "tax"}, follow_redirects=False)
    assert r.status_code == 302 and r.headers["location"] == "https://sprintax.example/ref?x=1"
    db = TestingSessionLocal()
    try:
        assert db.query(PartnerClick).filter(PartnerClick.partner_id == "sprintax").count() == before + 1
        assert {c.name for c in PartnerClick.__table__.columns} == {"id", "partner_id", "placement", "created_at"}
    finally:
        db.close()
    assert client.get("/partners/sprintax/go", params={"placement": "Bad Value!"}, follow_redirects=False).status_code == 422

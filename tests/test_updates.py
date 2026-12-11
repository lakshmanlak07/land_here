"""Rule-update feed drops unsourced entries; event counts are allow-listed and anonymous."""

import json

from app.models.app_event import AppEvent
from app.routes import updates as up
from tests.conftest import TestingSessionLocal


def _serve(monkeypatch, tmp_path, items):
    f = tmp_path / "u.json"
    f.write_text(json.dumps(items), encoding="utf-8")
    monkeypatch.setattr(up, "_FILE", f)
    up.load_updates.cache_clear()


def test_shipped_file_is_valid_and_has_only_sourced_entries():
    up.load_updates.cache_clear()
    raw = json.loads(up._FILE.read_text(encoding="utf-8"))
    assert all(up._valid(u) for u in raw)


def test_unsourced_or_malformed_updates_are_never_served(client, monkeypatch, tmp_path):
    good = {"id": "a", "date": "2026-12-01", "title": "T", "body": "B", "source": "https://www.uscis.gov/x", "corridors": ["US"]}
    other = {**good, "id": "b", "corridors": ["GB"]}
    _serve(monkeypatch, tmp_path, [good, other, {**good, "id": "c", "source": "http://x"}, {**good, "id": "d", "date": "soon"}, "junk"])
    try:
        assert [u["id"] for u in client.get("/updates").json()] == ["a", "b"]
        assert [u["id"] for u in client.get("/updates", params={"corridor": "us"}).json()] == ["a"]
    finally:
        up.load_updates.cache_clear()


def test_events_count_only_known_names(client):
    db = TestingSessionLocal()
    try:
        before = db.query(AppEvent).count()
        assert client.post("/events", json={"name": "paywall_view:vault"}).status_code == 204
        assert client.post("/events", json={"name": "made_up"}).status_code == 204
        assert db.query(AppEvent).count() == before + 1
        assert {c.name for c in AppEvent.__table__.columns} == {"id", "name", "created_at"}
    finally:
        db.close()

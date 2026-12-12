"""Launch-audit fixes: bounded profile fields, body size cap, literal search, keyed reset hash."""

import uuid

from app.routes.auth import _hash_code
from app.routes.universities import _like_escape


def _headers(client):
    r = client.post("/auth/register", json={"email": f"a{uuid.uuid4().hex[:10]}@example.com", "password": "password123"})
    assert r.status_code == 201, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_profile_fields_are_bounded_to_their_columns(client):
    h = _headers(client)
    for bad in [
        {"primary_goal": "x" * 31},
        {"first_month_priority": "x" * 31},
        {"confidence": 2**40},
        {"concerns": ["x"] * 21},
        {"origin_country_code": "INDIA"},
        {"destination_country_code": "1!"},
    ]:
        assert client.patch("/auth/me", headers=h, json=bad).status_code == 422, bad
    assert client.post("/auth/register", json={"email": "b@example.com", "password": "password123", "full_name": "x" * 201}).status_code == 422
    assert client.post("/auth/refresh", json={"refresh_token": "x" * 5000}).status_code == 422


def test_country_codes_are_uppercased_and_unknown_ones_are_422(client):
    h = _headers(client)
    r = client.patch("/auth/me", headers=h, json={"origin_country_code": "in"})
    assert r.status_code == 200 and r.json()["origin_country_code"] == "IN"
    assert client.patch("/auth/me", headers=h, json={"destination_country_code": "ZZ"}).status_code == 422


def test_oversized_bodies_are_refused_before_reading(client):
    r = client.post("/auth/login", content=b"{}", headers={"Content-Type": "application/json", "Content-Length": str(6 * 1024 * 1024)})
    assert r.status_code == 413


def test_like_wildcards_are_literal():
    assert _like_escape("100%_a\\b") == "100\\%\\_a\\\\b"


def test_reset_code_hash_is_keyed():
    import hashlib

    assert _hash_code("12345678") != hashlib.sha256(b"12345678").hexdigest()
    assert _hash_code("12345678") == _hash_code("12345678")


def test_refund_that_lands_during_the_purchase_insert_is_applied(client):
    """A REFUND stored while no purchase row existed is applied right after the row commits."""
    from datetime import datetime, timezone

    from app.models.purchase import PLATFORM_IOS, Purchase, PurchaseNotification
    from app.routes.purchases import _apply_late_refund
    from tests.conftest import TestingSessionLocal

    r = client.post("/auth/register", json={"email": f"r{uuid.uuid4().hex[:10]}@example.com", "password": "password123"})
    uid = uuid.UUID(client.get("/auth/me", headers={"Authorization": f"Bearer {r.json()['access_token']}"}).json()["id"])
    txn = f"race-{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    db = TestingSessionLocal()
    try:
        db.add(Purchase(user_id=uid, platform=PLATFORM_IOS, platform_transaction_id=txn, product_id="com.landhere.app.pro",
                        environment="Sandbox", purchased_at=now, verified_at=now))
        db.add(PurchaseNotification(notification_uuid=uuid.uuid4().hex, notification_type="REFUND",
                                    platform=PLATFORM_IOS, platform_transaction_id=txn))
        db.commit()
        _apply_late_refund(db, PLATFORM_IOS, txn)
        assert db.query(Purchase).filter(Purchase.platform_transaction_id == txn).one().revoked_at is not None
    finally:
        db.close()


def test_sweep_keeps_long_window_buckets_that_are_only_briefly_quiet(monkeypatch):
    """A sweep run by a 60 s bucket must not reset a 1 h bucket idle for 2 minutes."""
    from app.core import rate_limit as rl

    clock = [1000.0]
    monkeypatch.setattr(rl.time, "monotonic", lambda: clock[0])
    rl.reset_for_tests()
    rl._last_sweep = 0.0
    for _ in range(3):
        rl._memory_check("long", limit=3, window_seconds=3600)
    clock[0] += 120  # quiet for 2 minutes, well inside the hour
    rl._last_sweep = 0.0  # force the next call to sweep
    rl._memory_check("short", limit=100, window_seconds=60)
    try:
        rl._memory_check("long", limit=3, window_seconds=3600)
        raise AssertionError("1 h bucket was reset by a 60 s sweep")
    except Exception as e:  # HTTPException 429 expected
        assert getattr(e, "status_code", None) == 429
    rl.reset_for_tests()

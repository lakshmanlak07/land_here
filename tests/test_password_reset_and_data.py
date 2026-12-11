"""Password reset by emailed code, and the opt-in account copy of on-phone data."""

import json
import uuid
from datetime import datetime, timedelta, timezone

import pytest

import app.routes.auth as auth_routes
from app.models.password_reset import PasswordReset
from app.models.purchase import Purchase
from app.models.refresh_token import RefreshToken
from app.models.user_data import UserData
from tests.conftest import TestingSessionLocal


@pytest.fixture
def sent(monkeypatch):
    """Capture emails instead of sending them."""
    box: list[tuple[str, str, str]] = []
    monkeypatch.setattr(auth_routes, "send_mail", lambda to, subject, body: box.append((to, subject, body)))
    return box


def _register(client, password="password123"):
    email = f"pw_{uuid.uuid4().hex[:8]}@landhere-tests.example.com"
    r = client.post("/auth/register", json={"email": email, "password": password})
    assert r.status_code == 201
    return email, r.json()


def _code(box) -> str:
    return next(w for w in box[-1][2].split() if w.isdigit() and len(w) == 8)


def test_forgot_is_identical_for_unknown_and_known_email(client, sent):
    email, _ = _register(client)
    known = client.post("/auth/password/forgot", json={"email": email})
    unknown = client.post("/auth/password/forgot", json={"email": "nobody@landhere-tests.example.com"})
    assert known.status_code == unknown.status_code == 202
    assert known.json() == unknown.json()
    assert [to for to, _, _ in sent] == [email]


def test_reset_sets_password_revokes_sessions_and_is_single_use(client, sent):
    email, tokens = _register(client)
    client.post("/auth/password/forgot", json={"email": email.upper() + " "})
    code = _code(sent)
    r = client.post("/auth/password/reset", json={"email": email, "code": code, "new_password": "brand-new-pass"})
    assert r.status_code == 204
    assert client.post("/auth/login", json={"email": email, "password": "password123"}).status_code == 401
    assert client.post("/auth/login", json={"email": email, "password": "brand-new-pass"}).status_code == 200
    # The pre-reset refresh AND access tokens no longer work.
    assert client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]}).status_code == 401
    assert client.get("/auth/me", headers={"Authorization": f"Bearer {tokens['access_token']}"}).status_code == 401
    # The code cannot be used twice.
    again = client.post("/auth/password/reset", json={"email": email, "code": code, "new_password": "another-pass"})
    assert again.status_code == 400


def test_wrong_guesses_burn_the_code(client, sent):
    email, _ = _register(client)
    client.post("/auth/password/forgot", json={"email": email})
    code = _code(sent)
    wrong = f"{(int(code) + 1) % 10**8:08d}"
    for _ in range(auth_routes.RESET_MAX_ATTEMPTS):
        assert client.post("/auth/password/reset", json={"email": email, "code": wrong, "new_password": "x-password"}).status_code == 400
    # Even the right code is dead now.
    assert client.post("/auth/password/reset", json={"email": email, "code": code, "new_password": "x-password"}).status_code == 400


def test_new_request_kills_old_code_and_expired_codes_fail(client, sent):
    email, _ = _register(client)
    client.post("/auth/password/forgot", json={"email": email})
    old = _code(sent)
    client.post("/auth/password/forgot", json={"email": email})
    new = _code(sent)
    if old != new:
        assert client.post("/auth/password/reset", json={"email": email, "code": old, "new_password": "x-password"}).status_code == 400
    db = TestingSessionLocal()
    try:
        rec = db.query(PasswordReset).filter(PasswordReset.used_at.is_(None)).order_by(PasswordReset.created_at.desc()).first()
        rec.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
        db.commit()
    finally:
        db.close()
    assert client.post("/auth/password/reset", json={"email": email, "code": new, "new_password": "x-password"}).status_code == 400


def test_reset_rejects_bad_shapes(client):
    for body in ({"email": "a@b.co", "code": "123456", "new_password": "longenough"},
                 {"email": "a@b.co", "code": "abcdefgh", "new_password": "longenough"},
                 {"email": "a@b.co", "code": "12345678", "new_password": "short"}):
        assert client.post("/auth/password/reset", json=body).status_code == 422


def _grant_pro(client, access_token):
    uid = uuid.UUID(client.get("/auth/me", headers={"Authorization": f"Bearer {access_token}"}).json()["id"])
    db = TestingSessionLocal()
    try:
        now = datetime.now(timezone.utc)
        db.add(Purchase(user_id=uid, platform="ios", platform_transaction_id=f"t-{uuid.uuid4().hex}", product_id="com.landhere.app.pro",
                        environment="Sandbox", purchased_at=now, verified_at=now))
        db.commit()
    finally:
        db.close()


def _backup(n=1):
    return json.dumps({"app": "landhere", "version": 1, "exported": "2026-12-10", "data": {"jobs": json.dumps([n])}})


def test_account_data_round_trip_and_isolation(client):
    _, a = _register(client)
    _, b = _register(client)
    ha = {"Authorization": f"Bearer {a['access_token']}"}
    hb = {"Authorization": f"Bearer {b['access_token']}"}
    _grant_pro(client, a["access_token"])
    assert client.get("/account/data", headers=ha).status_code == 404
    assert client.put("/account/data", headers=ha, json={"data": _backup(1)}).status_code == 200
    assert client.put("/account/data", headers=ha, json={"data": _backup(2)}).status_code == 200
    assert client.get("/account/data", headers=ha).json()["data"] == _backup(2)
    assert client.get("/account/data", headers=hb).status_code == 404
    assert client.get("/account/data").status_code == 401
    for bad in ("not json", "[]", json.dumps({"app": "other"})):
        assert client.put("/account/data", headers=ha, json={"data": bad}).status_code == 422
    assert client.put("/account/data", headers=ha, json={"data": "x" * 2_000_001}).status_code == 422
    assert client.delete("/account/data", headers=ha).status_code == 204
    assert client.get("/account/data", headers=ha).status_code == 404


def test_account_deletion_removes_saved_data_and_codes(client, sent):
    email, a = _register(client)
    h = {"Authorization": f"Bearer {a['access_token']}"}
    _grant_pro(client, a["access_token"])
    assert client.put("/account/data", headers=h, json={"data": _backup()}).status_code == 200
    client.post("/auth/password/forgot", json={"email": email})
    me = client.get("/auth/me", headers=h).json()["id"]
    assert client.request("DELETE", "/account", headers=h, json={"password": "password123"}).status_code == 204
    db = TestingSessionLocal()
    try:
        uid = uuid.UUID(me)
        assert db.get(UserData, uid) is None
        assert db.query(PasswordReset).filter(PasswordReset.user_id == uid).count() == 0
        assert db.query(RefreshToken).filter(RefreshToken.user_id == uid).count() == 0
    finally:
        db.close()

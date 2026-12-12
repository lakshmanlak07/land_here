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

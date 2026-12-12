"""Request IDs, security headers and the privacy-safe access log."""

import json
import logging


def test_every_response_has_request_id_and_security_headers(client):
    for path in ("/", "/health/live", "/does-not-exist"):
        r = client.get(path)
        assert len(r.headers["x-request-id"]) >= 8
        assert r.headers["x-content-type-options"] == "nosniff"
        assert r.headers["x-frame-options"] == "DENY"
        assert r.headers["referrer-policy"] == "no-referrer"


def test_valid_incoming_request_id_is_echoed_and_invalid_is_replaced(client):
    assert client.get("/", headers={"X-Request-ID": "abc12345-xyz"}).headers["x-request-id"] == "abc12345-xyz"
    replaced = client.get("/", headers={"X-Request-ID": "bad id\nwith newline"}).headers["x-request-id"]
    assert replaced != "bad id\nwith newline" and "\n" not in replaced


def test_hsts_only_in_production(client, monkeypatch):
    from app.core.config import settings

    assert "strict-transport-security" not in client.get("/").headers
    monkeypatch.setattr(settings, "ENV", "production")
    assert client.get("/").headers["strict-transport-security"].startswith("max-age=")


def test_access_log_has_no_query_string_or_personal_data(client, caplog):
    from tests.test_purchases import _account

    email, h, _ = _account(client)
    with caplog.at_level(logging.INFO, logger="landhere.access"):
        client.get("/universities?search=secret-term", headers=h)
        client.post("/auth/login", json={"email": email, "password": "password123"})
    lines = [json.loads(r.getMessage()) for r in caplog.records if r.name == "landhere.access"]
    assert any(l["path"] == "/universities" for l in lines)
    blob = " ".join(r.getMessage() for r in caplog.records if r.name == "landhere.access")
    assert "secret-term" not in blob
    assert email not in blob
    assert "password" not in blob
    assert all(set(l) == {"request_id", "method", "path", "status", "duration_ms"} for l in lines)


def test_concurrency_limit_queues_then_sheds_with_503():
    """In-flight cap: with limit=1, a second request waits; past queue_timeout it
    gets 503 + Retry-After. Health checks bypass the cap. The slot is released."""
    import asyncio

    from app.core.middleware import ConcurrencyLimitMiddleware

    release = asyncio.Event()

    async def slow_app(scope, receive, send):
        if scope["path"] == "/slow":
            await release.wait()
        await send({"type": "http.response.start", "status": 200, "headers": []})
        await send({"type": "http.response.body", "body": b"ok"})

    async def call(app, path):
        sent = []

        async def send(message):
            sent.append(message)

        await app({"type": "http", "path": path, "method": "GET", "headers": []}, None, send)
        start = next(m for m in sent if m["type"] == "http.response.start")
        return start["status"], dict(start["headers"])

    async def scenario():
        app = ConcurrencyLimitMiddleware(slow_app, limit=1, queue_timeout=0.2)
        first = asyncio.create_task(call(app, "/slow"))
        await asyncio.sleep(0.05)
        status, headers = await call(app, "/other")          # queued, then shed
        health, _ = await call(app, "/health/live")           # bypasses the cap
        release.set()
        assert (await first)[0] == 200
        after, _ = await call(app, "/other")                  # slot released
        return status, headers, health, after

    status, headers, health, after = asyncio.run(scenario())
    assert status == 503 and headers[b"retry-after"] == b"2"
    assert health == 200 and after == 200


def test_unhandled_error_keeps_request_id_and_headers_without_leaking():
    from fastapi.testclient import TestClient
    from app.main import app

    async def boom():
        raise RuntimeError("secret internal detail")

    app.add_api_route("/__test_boom", boom, methods=["GET"])
    try:
        r = TestClient(app, raise_server_exceptions=False).get("/__test_boom")
    finally:
        app.router.routes = [rt for rt in app.router.routes if getattr(rt, "path", None) != "/__test_boom"]
    assert r.status_code == 500
    assert r.json() == {"detail": "Internal server error"}
    assert "secret internal detail" not in r.text
    assert len(r.headers["x-request-id"]) >= 8
    assert r.headers["x-content-type-options"] == "nosniff"


def test_unmatched_paths_are_not_logged_verbatim(client, caplog):
    with caplog.at_level(logging.INFO, logger="landhere.access"):
        client.get("/nonexistent/secrettoken123")
    blob = " ".join(r.getMessage() for r in caplog.records if r.name == "landhere.access")
    assert "secrettoken123" not in blob
    assert "<unmatched>" in blob


def test_a_stalled_request_body_releases_its_slot():
    """A client that sends headers then trickles (or stops sending) the body
    must not hold a concurrency slot indefinitely: each body read is bounded,
    and a stalled read ends the request as a client disconnect."""
    import asyncio

    from app.core.middleware import ConcurrencyLimitMiddleware

    async def body_reader(scope, receive, send):
        msg = await receive()
        status = 200 if msg["type"] == "http.request" else 499
        await send({"type": "http.response.start", "status": status, "headers": []})
        await send({"type": "http.response.body", "body": b""})

    async def stalled_receive():
        await asyncio.sleep(3600)

    async def call(app, receive):
        sent = []

        async def send(m):
            sent.append(m)

        await app({"type": "http", "path": "/auth/login", "method": "POST", "headers": []}, receive, send)
        return next(m["status"] for m in sent if m["type"] == "http.response.start")

    async def ok_receive():
        return {"type": "http.request", "body": b"{}", "more_body": False}

    async def scenario():
        app = ConcurrencyLimitMiddleware(body_reader, limit=1, queue_timeout=0.2, body_timeout=0.2)
        stalled = await asyncio.wait_for(call(app, stalled_receive), timeout=2)
        after = await call(app, ok_receive)  # the slot was released
        return stalled, after

    stalled, after = asyncio.run(scenario())
    assert stalled == 499 and after == 200


def test_receive_after_a_complete_body_is_not_cut_off():
    """Disconnect listeners await receive() after the body; that wait must not
    be ended by the body timeout."""
    import asyncio

    from app.core.middleware import ConcurrencyLimitMiddleware

    seen = []

    async def listener(scope, receive, send):
        seen.append(await receive())                       # the body
        seen.append(await asyncio.wait_for(receive(), 2))  # then waits for a disconnect
        await send({"type": "http.response.start", "status": 200, "headers": []})
        await send({"type": "http.response.body", "body": b""})

    msgs = [{"type": "http.request", "body": b"{}", "more_body": False}]

    async def receive():
        if msgs:
            return msgs.pop()
        await asyncio.sleep(0.5)  # longer than body_timeout
        return {"type": "http.disconnect", "late": True}

    async def scenario():
        app = ConcurrencyLimitMiddleware(listener, limit=1, body_timeout=0.1)

        async def send(m):
            pass

        await app({"type": "http", "path": "/x", "method": "POST", "headers": []}, receive, send)

    asyncio.run(scenario())
    assert seen[1].get("late") is True


def test_a_trickled_request_body_hits_the_total_deadline():
    """One chunk just inside the per-read timeout, forever, must still end:
    the whole body has a deadline too."""
    import asyncio

    from app.core.middleware import ConcurrencyLimitMiddleware

    async def reader(scope, receive, send):
        while True:
            msg = await receive()
            if msg["type"] != "http.request" or not msg.get("more_body"):
                break
        status = 499 if msg["type"] == "http.disconnect" else 200
        await send({"type": "http.response.start", "status": status, "headers": []})
        await send({"type": "http.response.body", "body": b""})

    async def trickle():
        await asyncio.sleep(0.05)  # well inside the 0.2 s per-read timeout
        return {"type": "http.request", "body": b"x", "more_body": True}

    async def scenario():
        app = ConcurrencyLimitMiddleware(reader, limit=1, body_timeout=0.2, body_deadline=0.5)
        statuses = []

        async def send(m):
            if m["type"] == "http.response.start":
                statuses.append(m["status"])

        await asyncio.wait_for(
            app({"type": "http", "path": "/x", "method": "POST", "headers": []}, trickle, send), timeout=3)
        return statuses[0]

    assert asyncio.run(scenario()) == 499


def test_chunked_body_over_the_cap_is_refused():
    """No Content-Length (chunked): the cap must still hold, counted as it arrives."""
    import asyncio

    from app.core.middleware import BodySizeLimitMiddleware

    reached = {"app": False}

    async def app(scope, receive, send):
        while True:
            m = await receive()
            if m["type"] == "http.disconnect" or not m.get("more_body"):
                break
        reached["app"] = True
        await send({"type": "http.response.start", "status": 200, "headers": []})
        await send({"type": "http.response.body", "body": b"ok"})

    chunks = [{"type": "http.request", "body": b"x" * 600, "more_body": True} for _ in range(5)]
    sent = []

    async def receive():
        return chunks.pop(0) if chunks else {"type": "http.request", "body": b"", "more_body": False}

    async def send(m):
        sent.append(m)

    mw = BodySizeLimitMiddleware(app, max_bytes=1000)
    asyncio.run(mw({"type": "http", "headers": []}, receive, send))
    assert sent[0]["status"] == 413
    assert len([m for m in sent if m["type"] == "http.response.start"]) == 1

    sent.clear()
    asyncio.run(mw({"type": "http", "headers": [(b"content-length", b"5000")]}, receive, send))
    assert sent[0]["status"] == 413


def test_body_under_the_cap_passes(client):
    r = client.post("/events", json={"name": "x"})
    assert r.status_code != 413

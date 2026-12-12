"""CON-18: an institution URL must be openable, or absent.

The client opens links through isSafeExternalUrl, which requires https. A bare
host such as "www.aamu.edu/" fails that check silently, so the "Official
website" row rendered and did nothing when pressed.
"""


import pytest

from app.core.url_normalise import normalise_official_url


@pytest.mark.parametrize(
    "raw,expected",
    [
        ("www.aamu.edu/", "https://www.aamu.edu/"),
        ("www.uah.edu", "https://www.uah.edu"),
        ("example.edu/admissions?x=1", "https://example.edu/admissions?x=1"),
        ("http://www.ua.edu/", "https://www.ua.edu/"),
        ("https://www.auburn.edu/", "https://www.auburn.edu/"),
        ("  www.ua.edu/  ", "https://www.ua.edu/"),
    ],
)
def test_normalise_upgrades_what_it_can(raw, expected):
    assert normalise_official_url(raw) == expected


@pytest.mark.parametrize(
    "raw",
    [
        None,
        "",
        "   ",
        "javascript:alert(1)",
        "JavaScript:alert(1)",
        "//evil.com",
        "user:pw@evil.com",
        "https://user:pw@evil.com",  # kept as-is; isSafeExternalUrl rejects credentials
        "tel:+15551234",
        "intent://x#Intent;end",
        "data:text/html,<script>",
        "not a host",
        "localhost",
        "ftp://files.example.edu",
    ],
)
def test_normalise_refuses_anything_it_cannot_make_safe(raw):
    """A hostile or meaningless value is dropped, never rewritten into a link."""
    result = normalise_official_url(raw)
    if raw == "https://user:pw@evil.com":
        # Passed through unchanged by design: the scheme is already https, and
        # the credential check belongs to isSafeExternalUrl on the client.
        assert result == raw
    else:
        assert result is None, f"{raw!r} became {result!r}"


def test_api_schema_serves_bare_host_as_https():
    """Rows stored before the normaliser still reach the app as https."""
    from app.schemas.university import UniversityDetail

    fields = {n: None for n in UniversityDetail.model_fields}
    fields.update(id="00000000-0000-0000-0000-000000000001", name="X", official_url="www.example.edu/")
    for k, f in UniversityDetail.model_fields.items():
        if fields[k] is None and f.is_required() and k not in ("official_url",):
            fields[k] = 0 if "int" in str(f.annotation) or "float" in str(f.annotation) else ("X" if "str" in str(f.annotation) else False)
    assert UniversityDetail.model_validate(fields).official_url == "https://www.example.edu/"
    fields["official_url"] = "javascript:alert(1)"
    assert UniversityDetail.model_validate(fields).official_url is None

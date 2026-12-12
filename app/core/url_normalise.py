"""Normalise an institution URL to something a client can actually open.

The College Scorecard feed returns `school.school_url` as a bare host, for
example "www.aamu.edu/". 281 of the 500 rows in data/universities.json were
stored that way, 159 of them among the 267 scored institutions that the ranking
screen links to.

The mobile client opens links through isSafeExternalUrl, which requires an
https scheme, so a bare host failed `new URL()` and the press did nothing at
all: no navigation, no error, no feedback. Normalising at ingest and in the
dataset loader means a bare host can no longer reach a device.

Upgrading is deliberately narrow. Only a string that already looks like a bare
hostname is given a scheme; anything carrying a scheme, an authority prefix or
credentials is rejected outright rather than rewritten, so this can never turn
a hostile value into an openable https link.
"""

from __future__ import annotations

import re

# Starts with an alphanumeric, contains a dot, ends the label run with a
# letters-only TLD of at least two characters, then nothing or a path.
# "user:pw@evil.com" fails because ':' cannot appear before the TLD match.
# "//evil.com" fails because it does not start with an alphanumeric.
_BARE_HOST = re.compile(r"^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}(?:[/?#].*)?$", re.IGNORECASE)


def normalise_official_url(raw: str | None) -> str | None:
    """Return an https URL, or None when the value is unusable.

    - https URL            -> unchanged
    - http URL             -> upgraded to https
    - bare host            -> prefixed with https://
    - anything else, or    -> None
      empty/None
    """
    if raw is None:
        return None
    s = raw.strip()
    if not s:
        return None

    low = s.lower()
    if low.startswith("https://"):
        return s
    if low.startswith("http://"):
        return "https://" + s[len("http://"):]
    # Any other scheme, protocol-relative URL or credential form is refused.
    if "://" in low or low.startswith("//") or ":" in low.split("/", 1)[0]:
        return None
    if _BARE_HOST.match(s):
        return "https://" + s
    return None

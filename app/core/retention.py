"""Delete rows nobody needs any more. Run at container start (start.sh) and
safe to run any time: every statement is an idempotent DELETE by age.

Refresh tokens are kept until 7 days past expiry, never deleted just for being
revoked: replay detection needs revoked-but-unexpired rows.
"""

import logging

from sqlalchemy import text

from app.core.database import engine

logger = logging.getLogger("landhere.retention")

# Postgres syntax; the job is a no-op off Postgres (tests use SQLite).
STATEMENTS = {
    "app_events": "DELETE FROM app_events WHERE created_at < now() - interval '180 days'",
    # Kept a year: partner payout disputes can lag months.
    "partner_clicks": "DELETE FROM partner_clicks WHERE created_at < now() - interval '365 days'",
    "password_resets": "DELETE FROM password_resets WHERE expires_at < now() - interval '1 day'",
    "refresh_tokens": "DELETE FROM refresh_tokens WHERE expires_at < now() - interval '7 days'",
}


def run() -> dict[str, int]:
    if engine.dialect.name != "postgresql":
        return {}
    deleted = {}
    with engine.begin() as conn:
        for table, sql in STATEMENTS.items():
            deleted[table] = conn.execute(text(sql)).rowcount
    logger.info("retention: %s", deleted)
    return deleted


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    print(run())

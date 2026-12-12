"""app_events

Anonymous product counts: event name and time only.

Revision ID: e1f3a5b7c9d2
Revises: d0e2f4a6b8c1
Create Date: 2026-12-11 00:00:00.000000
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = 'e1f3a5b7c9d2'
down_revision: Union[str, Sequence[str], None] = 'd0e2f4a6b8c1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "app_events",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("name", sa.String(60), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_app_events_name_created", "app_events", ["name", "created_at"])


def downgrade() -> None:
    op.drop_index("ix_app_events_name_created", table_name="app_events")
    op.drop_table("app_events")

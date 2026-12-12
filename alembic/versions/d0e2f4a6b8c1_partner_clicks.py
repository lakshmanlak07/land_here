"""partner_clicks

Anonymous tap counts for partner links: partner, placement and time only.

Revision ID: d0e2f4a6b8c1
Revises: c9d1e3f5a7b9
Create Date: 2026-12-11 00:00:00.000000
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = 'd0e2f4a6b8c1'
down_revision: Union[str, Sequence[str], None] = 'c9d1e3f5a7b9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "partner_clicks",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("partner_id", sa.String(40), nullable=False),
        sa.Column("placement", sa.String(40), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_partner_clicks_partner_created", "partner_clicks", ["partner_id", "created_at"])


def downgrade() -> None:
    op.drop_index("ix_partner_clicks_partner_created", table_name="partner_clicks")
    op.drop_table("partner_clicks")

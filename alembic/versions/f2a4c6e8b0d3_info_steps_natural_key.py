"""info_steps: unique natural key (origin, destination, phase, step_number)

The seed now syncs journey steps matched on this key (so corrected content
reaches databases seeded earlier). The constraint stops a duplicate row from
ever shadowing a corrected one.

Ported from release/prod-readiness (e7a9c1d3f5b7), re-parented onto main.

Revision ID: f2a4c6e8b0d3
Revises: e1f3a5b7c9d2
Create Date: 2026-12-12
"""
from typing import Sequence, Union

from alembic import op

revision: str = "f2a4c6e8b0d3"
down_revision: Union[str, Sequence[str], None] = "e1f3a5b7c9d2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_unique_constraint(
        "uq_info_steps_corridor_phase_step",
        "info_steps",
        ["origin_code", "destination_code", "phase", "step_number"],
    )


def downgrade() -> None:
    op.drop_constraint("uq_info_steps_corridor_phase_step", "info_steps", type_="unique")

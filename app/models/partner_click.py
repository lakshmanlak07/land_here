import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Index, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class PartnerClick(Base):
    """One row per tap on a partner link: which partner, where in the app, when.
    Deliberately no user id, IP or device data: the count is for reporting
    and reconciling partner payouts, not for tracking students."""

    __tablename__ = "partner_clicks"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    partner_id: Mapped[str] = mapped_column(String(40), nullable=False)
    placement: Mapped[str] = mapped_column(String(40), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    __table_args__ = (Index("ix_partner_clicks_partner_created", "partner_id", "created_at"),)

import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class UserData(Base):
    """One saved copy per account of what the app keeps on the phone (ticks,
    dates, trackers, tool inputs), uploaded only when the student turns account
    backup on. Stored as the app's own backup JSON (mobile/lib/backup.ts); the
    server checks size and JSON shape, never the contents. Deleted with the
    account (ON DELETE CASCADE)."""

    __tablename__ = "user_data"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    data: Mapped[str] = mapped_column(Text, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc)
    )

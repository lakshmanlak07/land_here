import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Integer, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class PasswordReset(Base):
    """A one-time password-reset code sent by email.

    Only a SHA-256 hash of the code is stored, so a database leak does not hand
    out working codes. A code dies on first use, on expiry, after MAX_ATTEMPTS
    wrong guesses, or when a newer code is requested for the same account.
    """

    __tablename__ = "password_resets"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    code_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    # Nullable in the migration (c9d1e3f5a7b9); the default always fills it.
    created_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=True
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    # Set on use, on too many wrong guesses, and when superseded by a newer code.
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

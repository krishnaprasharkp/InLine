from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    Index,
    Integer,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class AuthRateLimit(Base):
    __tablename__ = "auth_rate_limits"

    scope: Mapped[str] = mapped_column(
        String(32), primary_key=True
    )

    identity_hash: Mapped[str] = mapped_column(
        String(64), primary_key=True
    )

    window_start: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), primary_key=True
    )

    request_count: Mapped[int] = mapped_column(
        Integer, nullable=False
    )

    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )

    __table_args__ = (
        CheckConstraint(
            "request_count > 0",
            name="ck_rate_limit_positive_count",
        ),
        CheckConstraint(
            "expires_at > window_start",
            name="ck_rate_limit_valid_window",
        ),
        Index(
            "ix_auth_rate_limits_expires_at",
            "expires_at",
        ),
    )
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Booking(Base):
    __tablename__ = "bookings"

    __table_args__ = (
        CheckConstraint(
            "tickets > 0",
            name="ck_booking_positive_tickets",
        ),
        CheckConstraint(
            "total_price >= 0",
            name="ck_booking_positive_price",
        ),
        CheckConstraint(
            "status IN ('confirmed', 'cancelled')",
            name="ck_booking_valid_status",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"),
        index=True,
    )

    event_id: Mapped[int] = mapped_column(
        ForeignKey("events.id", ondelete="RESTRICT"),
        index=True,
    )

    tickets: Mapped[int] = mapped_column()

    total_price: Mapped[Decimal] = mapped_column(
        Numeric(22, 2)
    )

    status: Mapped[str] = mapped_column(
        String(20),
        default="confirmed",
    )

    booked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )

    cancelled_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

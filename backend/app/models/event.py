from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    Numeric,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Event(Base):
    __tablename__ = "events"

    __table_args__ = (
        CheckConstraint(
            "ticket_price >= 0",
            name="ck_event_positive_price",
        ),
        CheckConstraint(
            "seats_available >= 0",
            name="ck_event_available_seats",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    event_code: Mapped[str] = mapped_column(
        String(50), unique=True, nullable=False
    )

    name: Mapped[str] = mapped_column(String(200))
    venue: Mapped[str] = mapped_column(String(200))
    category: Mapped[str] = mapped_column(String(100))

    event_datetime: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        index=True,
    )

    ticket_price: Mapped[Decimal] = mapped_column(
        Numeric(12, 2)
    )

    seats_available: Mapped[int] = mapped_column()

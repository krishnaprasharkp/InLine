from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.booking import Booking
from app.models.event import Event
from app.services.events import (
    EventNotFoundError,
    get_event,
)


class InsufficientSeatsError(Exception):
    pass


class EventStartedError(Exception):
    pass


class BookingNotFoundError(Exception):
    pass


class BookingOwnershipError(Exception):
    pass


class BookingAlreadyCancelledError(Exception):
    pass


class CancellationInventoryError(Exception):
    pass


def book_tickets(
    db: Session,
    event_id: int,
    user_id: int,
    tickets: int,
) -> Booking:
    try:
        event = get_event(
            db, event_id, lock=True
        )

        if event.event_datetime <= datetime.now(timezone.utc):
            raise EventStartedError()

        if tickets > event.seats_available:
            raise InsufficientSeatsError()

        if type(tickets) is not int or tickets < 1:
            raise ValueError("Invalid ticket quantity")

        event.seats_available -= tickets

        booking = Booking(
            user_id=user_id,
            event_id=event.id,
            tickets=tickets,
            total_price=event.ticket_price * tickets,
            status="confirmed",
        )

        db.add(booking)
        db.flush()
        db.commit()

        return booking

    except Exception:
        db.rollback()
        raise


def list_user_bookings(
    db: Session,
    user_id: int,
) -> list[Booking]:
    statement = (
        select(Booking)
        .where(Booking.user_id == user_id)
        .order_by(
            Booking.booked_at.desc(),
            Booking.id.desc(),
        )
    )

    return list(db.scalars(statement).all())


def cancel_booking(
    db: Session,
    booking_id: int,
    user_id: int,
) -> Booking:
    try:
        statement = (
            select(Booking)
            .where(Booking.id == booking_id)
            .with_for_update()
        )

        booking = db.scalar(statement)

        if booking is None:
            raise BookingNotFoundError()

        if booking.user_id != user_id:
            raise BookingOwnershipError()

        if booking.status == "cancelled":
            raise BookingAlreadyCancelledError()

        event = get_event(
            db, booking.event_id, lock=True
        )

        if event.event_datetime <= datetime.now(timezone.utc):
            raise EventStartedError()

        if event.seats_available > 2147483647 - booking.tickets:
            raise CancellationInventoryError()

        booking.status = "cancelled"
        booking.cancelled_at = datetime.now(timezone.utc)

        event.seats_available += booking.tickets

        db.flush()
        db.commit()

        return booking

    except Exception:
        db.rollback()
        raise

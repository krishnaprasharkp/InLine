from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from threading import Barrier

import pytest
from sqlalchemy import func, select

from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User
from app.services.bookings import (
    BookingAlreadyCancelledError,
    InsufficientSeatsError,
    book_tickets,
    cancel_booking,
)
from app.services.events import add_seats
from tests.conftest import TestSession


@pytest.fixture
def inventory():
    with TestSession() as db:
        user = User(
            email="stress@example.com",
            password_hash="unused",
            role="customer",
        )

        event = Event(
            event_code="STRESS-001",
            name="Concurrency Summit",
            venue="Bengaluru",
            category="conference",
            event_datetime=(
                datetime.now(timezone.utc)
                + timedelta(days=5)
            ),
            ticket_price=Decimal("499.00"),
            seats_available=10,
        )

        db.add_all([user, event])
        db.commit()

        return event.id, user.id


def test_100_booking_attempts_for_10_seats(inventory):
    event_id, user_id = inventory
    barrier = Barrier(10)

    def attempt(_):
        barrier.wait(timeout=30)

        with TestSession() as db:
            try:
                book_tickets(db, event_id, user_id, 1)
                return "confirmed"

            except InsufficientSeatsError:
                return "rejected"

    with ThreadPoolExecutor(max_workers=10) as executor:
        results = list(executor.map(attempt, range(100)))

    confirmed = results.count("confirmed")
    rejected = results.count("rejected")

    with TestSession() as db:
        remaining = db.get(Event, event_id).seats_available

        bookings = db.scalar(
            select(func.count(Booking.id)).where(
                Booking.event_id == event_id,
                Booking.status == "confirmed",
            )
        )

    print(
        f"\nBooking attempts: 100"
        f"\nConfirmed: {confirmed}"
        f"\nRejected: {rejected}"
        f"\nRemaining seats: {remaining}"
        f"\nPersisted bookings: {bookings}"
    )

    assert confirmed == 10
    assert rejected == 90
    assert remaining == 0
    assert bookings == 10


def test_concurrent_cancellation_restores_seats_once(
    inventory,
):
    event_id, user_id = inventory

    with TestSession() as db:
        booking = book_tickets(
            db, event_id, user_id, 3
        )
        booking_id = booking.id

    barrier = Barrier(2)

    def attempt(_):
        barrier.wait(timeout=30)

        with TestSession() as db:
            try:
                cancel_booking(
                    db, booking_id, user_id
                )
                return "cancelled"

            except BookingAlreadyCancelledError:
                return "rejected"

    with ThreadPoolExecutor(max_workers=2) as executor:
        results = list(executor.map(attempt, range(2)))

    with TestSession() as db:
        event = db.get(Event, event_id)
        booking = db.get(Booking, booking_id)

        assert event.seats_available == 10
        assert booking.status == "cancelled"

    assert results.count("cancelled") == 1
    assert results.count("rejected") == 1


def test_booking_failure_rolls_back_inventory(
    inventory, monkeypatch
):
    event_id, user_id = inventory

    def fail_commit():
        raise RuntimeError("Simulated transaction failure")

    with TestSession() as db:
        monkeypatch.setattr(db, "commit", fail_commit)

        with pytest.raises(
            RuntimeError,
            match="Simulated transaction failure",
        ):
            book_tickets(db, event_id, user_id, 3)

    with TestSession() as db:
        event = db.get(Event, event_id)

        count = db.scalar(
            select(func.count(Booking.id)).where(
                Booking.event_id == event_id
            )
        )

        assert event.seats_available == 10
        assert count == 0


def test_concurrent_seat_additions_do_not_lose_updates(
    inventory,
):
    event_id, _ = inventory
    barrier = Barrier(10)

    def increase(_):
        barrier.wait(timeout=30)

        with TestSession() as db:
            add_seats(db, event_id, 5)

    with ThreadPoolExecutor(max_workers=10) as executor:
        list(executor.map(increase, range(10)))

    with TestSession() as db:
        event = db.get(Event, event_id)
        assert event.seats_available == 60

from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient

from app.core.security import create_access_token
from app.main import app
from app.models.event import Event
from app.models.user import User
from tests.conftest import TestSession

client = TestClient(app)


def create_customer(email):
    with TestSession() as db:
        user = User(
            email=email,
            password_hash="unused",
            role="customer",
        )
        db.add(user)
        db.commit()

        return {
            "Authorization": f"Bearer {create_access_token(user.id)}"
        }


@pytest.fixture
def customer():
    return create_customer("buyer@example.com")


@pytest.fixture
def other_customer():
    return create_customer("other@example.com")


@pytest.fixture
def event_id():
    with TestSession() as db:
        event = Event(
            event_code="BOOK-001",
            name="InLine Live",
            venue="Bengaluru",
            category="concert",
            event_datetime=(
                datetime.now(timezone.utc) + timedelta(days=5)
            ),
            ticket_price=Decimal("499.00"),
            seats_available=10,
        )
        db.add(event)
        db.commit()
        return event.id


def available_seats(event_id):
    with TestSession() as db:
        return db.get(Event, event_id).seats_available


def book(event_id, customer, tickets=2):
    return client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": tickets},
        headers=customer,
    )


def cancel(booking_id, customer):
    return client.post(
        f"/api/bookings/{booking_id}/cancel",
        headers=customer,
    )


def test_customer_can_book_tickets(event_id, customer):
    response = book(event_id, customer)

    assert response.status_code == 201
    data = response.json()

    assert data["tickets"] == 2
    assert data["status"] == "confirmed"
    assert Decimal(str(data["total_price"])) == Decimal("998.00")
    assert available_seats(event_id) == 8


def test_booking_all_remaining_seats(event_id, customer):
    response = book(event_id, customer, 10)

    assert response.status_code == 201
    assert available_seats(event_id) == 0


def test_booking_exceeding_inventory_is_rejected(
    event_id, customer
):
    response = book(event_id, customer, 11)

    assert response.status_code == 409
    assert available_seats(event_id) == 10


@pytest.mark.parametrize("tickets", [0, -1, 2.5, True, "2"])
def test_invalid_ticket_quantity(event_id, customer, tickets):
    response = book(event_id, customer, tickets)

    assert response.status_code == 422
    assert available_seats(event_id) == 10


def test_past_event_cannot_be_booked(event_id, customer):
    with TestSession() as db:
        event = db.get(Event, event_id)
        event.event_datetime = (
            datetime.now(timezone.utc) - timedelta(days=1)
        )
        db.commit()

    response = book(event_id, customer)

    assert response.status_code == 409
    assert available_seats(event_id) == 10


def test_nonexistent_event_returns_404(customer):
    assert book(999999, customer).status_code == 404


def test_booking_requires_authentication(event_id):
    response = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 2},
    )
    assert response.status_code == 401


def test_customer_can_view_own_bookings(event_id, customer):
    assert book(event_id, customer).status_code == 201

    response = client.get(
        "/api/bookings/me",
        headers=customer,
    )

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_customer_cannot_view_other_users_bookings(
    event_id, customer, other_customer
):
    assert book(event_id, customer).status_code == 201

    response = client.get(
        "/api/bookings/me",
        headers=other_customer,
    )

    assert response.status_code == 200
    assert response.json() == []


def test_booking_price_is_preserved(event_id, customer):
    assert book(event_id, customer).status_code == 201

    with TestSession() as db:
        event = db.get(Event, event_id)
        event.ticket_price = Decimal("999.00")
        db.commit()

    response = client.get(
        "/api/bookings/me",
        headers=customer,
    )

    price = response.json()[0]["total_price"]
    assert Decimal(str(price)) == Decimal("998.00")


def test_cancellation_restores_inventory(event_id, customer):
    booking = book(event_id, customer)
    assert booking.status_code == 201

    response = cancel(booking.json()["id"], customer)

    assert response.status_code == 200
    assert response.json()["status"] == "cancelled"
    assert available_seats(event_id) == 10


def test_double_cancellation_is_rejected(event_id, customer):
    booking = book(event_id, customer)
    assert booking.status_code == 201
    booking_id = booking.json()["id"]

    assert cancel(booking_id, customer).status_code == 200
    assert cancel(booking_id, customer).status_code == 409
    assert available_seats(event_id) == 10


def test_customer_cannot_cancel_another_users_booking(
    event_id, customer, other_customer
):
    booking = book(event_id, customer)
    assert booking.status_code == 201

    response = cancel(
        booking.json()["id"], other_customer
    )

    assert response.status_code == 403
    assert available_seats(event_id) == 8


def test_cancellation_after_event_starts_is_rejected(
    event_id, customer
):
    booking = book(event_id, customer)
    assert booking.status_code == 201

    with TestSession() as db:
        event = db.get(Event, event_id)
        event.event_datetime = (
            datetime.now(timezone.utc) - timedelta(minutes=1)
        )
        db.commit()

    response = cancel(booking.json()["id"], customer)

    assert response.status_code == 409
    assert available_seats(event_id) == 8

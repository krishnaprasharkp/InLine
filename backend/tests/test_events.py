from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.core.security import create_access_token
from app.main import app
from app.models.user import User
from tests.conftest import TestSession

client = TestClient(app)


@pytest.fixture
def admin_headers():
    with TestSession() as db:
        user = User(
            email="admin@example.com",
            password_hash="unused",
            role="admin",
        )
        db.add(user)
        db.commit()
        token = create_access_token(user.id)

    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def customer_headers():
    with TestSession() as db:
        user = User(
            email="customer@example.com",
            password_hash="unused",
            role="customer",
        )
        db.add(user)
        db.commit()
        token = create_access_token(user.id)

    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def event_payload():
    return {
        "event_code": "INL-001",
        "name": "Technology Summit",
        "venue": "Bengaluru Convention Centre",
        "category": "conference",
        "event_datetime": (
            datetime.now(timezone.utc) + timedelta(days=10)
        ).isoformat(),
        "ticket_price": "499.00",
        "seats_available": 100,
    }


def test_admin_can_create_event(admin_headers, event_payload):
    response = client.post(
        "/api/events",
        json=event_payload,
        headers=admin_headers,
    )

    assert response.status_code == 201
    data = response.json()
    assert data["event_code"] == "INL-001"
    assert data["seats_available"] == 100
    assert "id" in data


def test_customer_cannot_create_event(
    customer_headers, event_payload
):
    response = client.post(
        "/api/events",
        json=event_payload,
        headers=customer_headers,
    )

    assert response.status_code == 403


def test_unauthenticated_user_cannot_view_events():
    response = client.get("/api/events")
    assert response.status_code == 401


def test_duplicate_event_code_is_rejected(
    admin_headers, event_payload
):
    assert client.post(
        "/api/events",
        json=event_payload,
        headers=admin_headers,
    ).status_code == 201

    response = client.post(
        "/api/events",
        json=event_payload,
        headers=admin_headers,
    )

    assert response.status_code == 409


def test_customer_can_view_upcoming_events(
    admin_headers, customer_headers, event_payload
):
    assert client.post(
        "/api/events",
        json=event_payload,
        headers=admin_headers,
    ).status_code == 201

    response = client.get(
        "/api/events",
        headers=customer_headers,
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["name"] == "Technology Summit"


def test_search_events_by_name(
    admin_headers, customer_headers, event_payload
):
    assert client.post(
        "/api/events",
        json=event_payload,
        headers=admin_headers,
    ).status_code == 201

    response = client.get(
        "/api/events/search",
        params={"name": "technology"},
        headers=customer_headers,
    )

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_search_events_by_category(
    admin_headers, customer_headers, event_payload
):
    assert client.post(
        "/api/events",
        json=event_payload,
        headers=admin_headers,
    ).status_code == 201

    response = client.get(
        "/api/events/search",
        params={"category": "sports"},
        headers=customer_headers,
    )

    assert response.status_code == 200
    assert response.json() == []


def test_admin_can_update_event(
    admin_headers, event_payload
):
    created = client.post(
        "/api/events",
        json=event_payload,
        headers=admin_headers,
    )

    assert created.status_code == 201
    event_id = created.json()["id"]

    response = client.put(
        f"/api/events/{event_id}",
        json={**event_payload, "name": "Updated Summit"},
        headers=admin_headers,
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated Summit"


def test_admin_can_delete_event(
    admin_headers, event_payload
):
    created = client.post(
        "/api/events",
        json=event_payload,
        headers=admin_headers,
    )

    assert created.status_code == 201
    event_id = created.json()["id"]

    response = client.delete(
        f"/api/events/{event_id}",
        headers=admin_headers,
    )

    assert response.status_code == 204


def test_negative_ticket_price_is_rejected(
    admin_headers, event_payload
):
    response = client.post(
        "/api/events",
        json={**event_payload, "ticket_price": "-100.00"},
        headers=admin_headers,
    )

    assert response.status_code == 422


def test_negative_seat_inventory_is_rejected(
    admin_headers, event_payload
):
    response = client.post(
        "/api/events",
        json={**event_payload, "seats_available": -10},
        headers=admin_headers,
    )

    assert response.status_code == 422


def test_admin_can_add_seats(
    admin_headers, event_payload
):
    created = client.post(
        "/api/events",
        json=event_payload,
        headers=admin_headers,
    )

    assert created.status_code == 201
    event_id = created.json()["id"]

    response = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 50},
        headers=admin_headers,
    )

    assert response.status_code == 200
    assert response.json()["seats_available"] == 150


def test_event_with_bookings_cannot_be_deleted(
    admin_headers, customer_headers, event_payload
):
    created = client.post(
        "/api/events",
        json=event_payload,
        headers=admin_headers,
    )
    assert created.status_code == 201
    event_id = created.json()["id"]

    booked = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 2},
        headers=customer_headers,
    )
    assert booked.status_code == 201

    response = client.delete(
        f"/api/events/{event_id}",
        headers=admin_headers,
    )

    assert response.status_code == 409


def test_stale_event_update_cannot_restore_booked_seats(
    admin_headers, customer_headers, event_payload
):
    created = client.post(
        "/api/events",
        json=event_payload,
        headers=admin_headers,
    )
    assert created.status_code == 201
    event_id = created.json()["id"]

    booked = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 2},
        headers=customer_headers,
    )
    assert booked.status_code == 201

    response = client.put(
        f"/api/events/{event_id}",
        json={**event_payload, "name": "Updated Summit"},
        headers=admin_headers,
    )

    assert response.status_code == 200
    assert response.json()["seats_available"] == 98


def test_duplicate_event_code_on_update_is_rejected(
    admin_headers, event_payload
):
    first = client.post(
        "/api/events",
        json=event_payload,
        headers=admin_headers,
    )
    assert first.status_code == 201

    second = client.post(
        "/api/events",
        json={**event_payload, "event_code": "INL-002"},
        headers=admin_headers,
    )
    assert second.status_code == 201

    response = client.put(
        f"/api/events/{second.json()['id']}",
        json=event_payload,
        headers=admin_headers,
    )

    assert response.status_code == 409


def test_search_by_venue_and_price(
    admin_headers, customer_headers, event_payload
):
    assert client.post(
        "/api/events",
        json=event_payload,
        headers=admin_headers,
    ).status_code == 201

    response = client.get(
        "/api/events/search",
        params={
            "venue": "bengaluru",
            "min_price": 400,
            "max_price": 500,
        },
        headers=customer_headers,
    )

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_invalid_price_range_is_rejected(customer_headers):
    response = client.get(
        "/api/events/search",
        params={
            "min_price": 1000,
            "max_price": 100,
        },
        headers=customer_headers,
    )

    assert response.status_code == 422

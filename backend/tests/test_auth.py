from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_user_can_register_with_valid_credentials():
    response = client.post(
        "/api/auth/register",
        json={
            "email": "customer@example.com",
            "password": "SecurePass123!",
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "customer@example.com"
    assert data["role"] == "customer"
    assert "password" not in data
    assert "password_hash" not in data


def test_duplicate_email_is_rejected():
    payload = {
        "email": "customer@example.com",
        "password": "SecurePass123!",
    }

    assert client.post(
        "/api/auth/register", json=payload
    ).status_code == 201

    response = client.post(
        "/api/auth/register", json=payload
    )

    assert response.status_code == 409


def test_email_is_case_insensitive():
    first = {
        "email": "Customer@example.com",
        "password": "SecurePass123!",
    }

    second = {
        "email": "customer@example.com",
        "password": "SecurePass123!",
    }

    assert client.post(
        "/api/auth/register", json=first
    ).status_code == 201

    assert client.post(
        "/api/auth/register", json=second
    ).status_code == 409


def test_invalid_email_is_rejected():
    response = client.post(
        "/api/auth/register",
        json={
            "email": "invalid-email",
            "password": "SecurePass123!",
        },
    )

    assert response.status_code == 422


def test_short_password_is_rejected():
    response = client.post(
        "/api/auth/register",
        json={
            "email": "customer@example.com",
            "password": "123",
        },
    )

    assert response.status_code == 422


def test_user_cannot_register_as_admin():
    response = client.post(
        "/api/auth/register",
        json={
            "email": "customer@example.com",
            "password": "SecurePass123!",
            "role": "admin",
        },
    )

    assert response.status_code == 422


def test_password_is_stored_as_secure_hash():
    from sqlalchemy import select

    from app.core.security import verify_password
    from app.models.user import User
    from tests.conftest import TestSession

    password = "SecurePass123!"

    response = client.post(
        "/api/auth/register",
        json={
            "email": "customer@example.com",
            "password": password,
        },
    )

    assert response.status_code == 201

    with TestSession() as db:
        user = db.scalar(
            select(User).where(
                User.email == "customer@example.com"
            )
        )

        assert user is not None
        assert user.password_hash != password
        assert user.password_hash.startswith("$argon2id$")
        assert verify_password(password, user.password_hash)


def test_registered_user_can_login():
    payload = {
        "email": "customer@example.com",
        "password": "SecurePass123!",
    }

    assert client.post(
        "/api/auth/register", json=payload
    ).status_code == 201

    response = client.post(
        "/api/auth/login", json=payload
    )

    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"


def test_login_rejects_incorrect_password():
    client.post(
        "/api/auth/register",
        json={
            "email": "customer@example.com",
            "password": "SecurePass123!",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "customer@example.com",
            "password": "IncorrectPassword",
        },
    )

    assert response.status_code == 401


def test_login_rejects_unknown_user():
    response = client.post(
        "/api/auth/login",
        json={
            "email": "unknown@example.com",
            "password": "SecurePass123!",
        },
    )

    assert response.status_code == 401


def test_login_email_is_case_insensitive():
    client.post(
        "/api/auth/register",
        json={
            "email": "customer@example.com",
            "password": "SecurePass123!",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "CUSTOMER@example.com",
            "password": "SecurePass123!",
        },
    )

    assert response.status_code == 200


def test_authenticated_user_can_view_profile():
    payload = {
        "email": "customer@example.com",
        "password": "SecurePass123!",
    }

    assert client.post(
        "/api/auth/register", json=payload
    ).status_code == 201

    login = client.post(
        "/api/auth/login", json=payload
    )
    assert login.status_code == 200

    token = login.json()["access_token"]

    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["email"] == payload["email"]
    assert response.json()["role"] == "customer"
    assert "password_hash" not in response.json()


def test_profile_requires_authentication():
    assert client.get("/api/auth/me").status_code == 401

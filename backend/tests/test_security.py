from datetime import datetime, timedelta, timezone

import jwt
import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.core.config import settings
from app.core.database import get_db
from app.core.security import create_access_token
from app.main import app
from app.models.user import User
from tests.conftest import TestSession


@pytest.fixture
def security_client():
    from app.core.dependencies import (
        get_current_user,
        require_admin,
    )

    test_app = FastAPI()

    @test_app.get("/protected")
    def protected(user=Depends(get_current_user)):
        return {"email": user.email}

    @test_app.get("/admin")
    def admin(user=Depends(require_admin)):
        return {"role": user.role}

    test_app.dependency_overrides[get_db] = (
        app.dependency_overrides[get_db]
    )

    with TestClient(test_app) as client:
        yield client


@pytest.fixture
def customer_id():
    with TestSession() as db:
        user = User(
            email="customer@example.com",
            password_hash="unused-in-this-test",
            role="customer",
        )
        db.add(user)
        db.commit()
        return user.id


@pytest.fixture
def admin_id():
    with TestSession() as db:
        user = User(
            email="admin@example.com",
            password_hash="unused-in-this-test",
            role="admin",
        )
        db.add(user)
        db.commit()
        return user.id


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


def test_missing_token_is_rejected(security_client):
    assert security_client.get(
        "/protected"
    ).status_code == 401


def test_valid_token_grants_access(
    security_client, customer_id
):
    response = security_client.get(
        "/protected",
        headers=bearer(create_access_token(customer_id)),
    )
    assert response.status_code == 200
    assert response.json()["email"] == "customer@example.com"


def test_expired_token_is_rejected(
    security_client, customer_id
):
    now = datetime.now(timezone.utc)

    token = jwt.encode(
        {
            "sub": str(customer_id),
            "iat": now - timedelta(hours=1),
            "exp": now - timedelta(minutes=1),
        },
        settings.jwt_secret.get_secret_value(),
        algorithm="HS256",
    )

    assert security_client.get(
        "/protected", headers=bearer(token)
    ).status_code == 401


def test_invalid_signature_is_rejected(
    security_client, customer_id
):
    now = datetime.now(timezone.utc)

    token = jwt.encode(
        {
            "sub": str(customer_id),
            "iat": now,
            "exp": now + timedelta(minutes=30),
        },
        "incorrect-signing-key-for-security-test",
        algorithm="HS256",
    )

    assert security_client.get(
        "/protected", headers=bearer(token)
    ).status_code == 401


def test_customer_cannot_access_admin_endpoint(
    security_client, customer_id
):
    response = security_client.get(
        "/admin",
        headers=bearer(create_access_token(customer_id)),
    )
    assert response.status_code == 403


def test_admin_can_access_admin_endpoint(
    security_client, admin_id
):
    response = security_client.get(
        "/admin",
        headers=bearer(create_access_token(admin_id)),
    )
    assert response.status_code == 200


def test_token_for_nonexistent_user_is_rejected(
    security_client,
):
    response = security_client.get(
        "/protected",
        headers=bearer(create_access_token(999999)),
    )
    assert response.status_code == 401

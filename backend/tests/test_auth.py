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

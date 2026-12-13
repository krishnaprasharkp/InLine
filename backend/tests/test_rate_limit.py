from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

LOGIN_URL = "/api/auth/login"
ACCOUNT_LIMIT = 5

CREDENTIALS = {
    "email": "rate-limit@example.com",
    "password": "IncorrectPassword123!",
}


def test_login_requests_within_limit_are_processed():
    for _ in range(ACCOUNT_LIMIT):
        response = client.post(
            LOGIN_URL,
            json=CREDENTIALS,
        )

        assert response.status_code == 401


def test_login_requests_exceeding_account_limit_are_rejected():
    for _ in range(ACCOUNT_LIMIT):
        response = client.post(
            LOGIN_URL,
            json=CREDENTIALS,
        )
        assert response.status_code == 401

    response = client.post(
        LOGIN_URL,
        json=CREDENTIALS,
    )

    assert response.status_code == 429


def test_rate_limited_response_contains_retry_after():
    for _ in range(ACCOUNT_LIMIT):
        response = client.post(
            LOGIN_URL,
            json=CREDENTIALS,
        )
        assert response.status_code == 401

    response = client.post(
        LOGIN_URL,
        json=CREDENTIALS,
    )

    assert response.status_code == 429
    assert "Retry-After" in response.headers

    retry_after = int(response.headers["Retry-After"])

    assert 1 <= retry_after <= 60
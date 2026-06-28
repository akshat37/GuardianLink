import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio


async def test_send_otp_valid_phone(client: AsyncClient):
    resp = await client.post("/api/v1/auth/send-otp", json={"phone": "+919876543299"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["message"] == "OTP sent"
    assert "session_id" in data


async def test_send_otp_invalid_phone(client: AsyncClient):
    resp = await client.post("/api/v1/auth/send-otp", json={"phone": "12345"})
    assert resp.status_code == 422


async def test_verify_otp_debug_mode(client: AsyncClient, monkeypatch):
    monkeypatch.setattr("app.config.settings.DEBUG", True)
    resp = await client.post(
        "/api/v1/auth/verify-otp",
        json={"phone": "+919811122233", "otp": "123456", "session_id": "test-session"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["phone"] == "+919811122233"


async def test_verify_otp_wrong(client: AsyncClient, monkeypatch):
    monkeypatch.setattr("app.config.settings.DEBUG", False)
    resp = await client.post(
        "/api/v1/auth/verify-otp",
        json={"phone": "+919811122244", "otp": "000000", "session_id": "bad-session"},
    )
    assert resp.status_code == 401


async def test_get_me_valid_token(client: AsyncClient, rider_auth_headers):
    resp = await client.get("/api/v1/auth/me", headers=rider_auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["role"] == "rider"
    assert "phone" in data


async def test_get_me_no_token(client: AsyncClient):
    resp = await client.get("/api/v1/auth/me")
    assert resp.status_code == 401


async def test_send_otp_rate_limit(client: AsyncClient):
    """After 5 requests the 6th returns 429. Run last so other tests are not blocked."""
    for _ in range(5):
        await client.post("/api/v1/auth/send-otp", json={"phone": "+919000000099"})
    resp = await client.post("/api/v1/auth/send-otp", json={"phone": "+919000000099"})
    assert resp.status_code == 429

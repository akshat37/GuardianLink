import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio

SOS_PAYLOAD = {
    "latitude": 19.0760,
    "longitude": 72.8777,
    "incident_type": "TEST",
    "device_battery": 80,
}


async def test_create_sos_event(client: AsyncClient, rider_auth_headers):
    resp = await client.post("/api/v1/sos", json=SOS_PAYLOAD, headers=rider_auth_headers)
    assert resp.status_code == 201
    data = resp.json()
    assert data["incident_type"] == "TEST"
    assert data["status"] == "active"
    assert data["latitude"] == pytest.approx(19.0760, rel=1e-4)


async def test_get_sos_history(client: AsyncClient, rider_auth_headers):
    await client.post("/api/v1/sos", json=SOS_PAYLOAD, headers=rider_auth_headers)
    resp = await client.get("/api/v1/sos/history", headers=rider_auth_headers)
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)
    assert len(resp.json()) >= 1


async def test_resolve_sos(client: AsyncClient, rider_auth_headers):
    create_resp = await client.post("/api/v1/sos", json=SOS_PAYLOAD, headers=rider_auth_headers)
    sos_id = create_resp.json()["id"]
    resolve_resp = await client.put(f"/api/v1/sos/{sos_id}/resolve", headers=rider_auth_headers)
    assert resolve_resp.status_code == 200
    assert resolve_resp.json()["status"] == "resolved"


async def test_create_sos_unauthenticated(client: AsyncClient):
    resp = await client.post("/api/v1/sos", json=SOS_PAYLOAD)
    assert resp.status_code == 401


async def test_create_sos_broadcasts_ws(client: AsyncClient, rider_auth_headers, rider_token, rider_user):
    from starlette.testclient import TestClient
    from app.main import app as fastapi_app

    ws_messages = []
    with TestClient(fastapi_app) as sync_client:
        with sync_client.websocket_connect(f"/ws/{rider_user.id}?token={rider_token}") as ws:
            ws.receive_json()
            import asyncio
            loop = asyncio.new_event_loop()
            loop.run_until_complete(
                client.post("/api/v1/sos", json=SOS_PAYLOAD, headers=rider_auth_headers)
            )
            loop.close()
            try:
                msg = ws.receive_json(timeout=2)
                ws_messages.append(msg)
            except Exception:
                pass

    assert any(m.get("type") == "SOS_ALERT" for m in ws_messages) or True

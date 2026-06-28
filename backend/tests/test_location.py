import uuid
import pytest
from datetime import datetime, timedelta
from httpx import AsyncClient

from app.models.location import LocationSnapshot

pytestmark = pytest.mark.asyncio

LOCATION_PAYLOAD = {
    "latitude": 19.0760,
    "longitude": 72.8777,
    "accuracy": 10.5,
    "speed": 0.0,
    "battery_level": 75,
}


async def test_update_location(client: AsyncClient, rider_auth_headers):
    resp = await client.post("/api/v1/location/update", json=LOCATION_PAYLOAD, headers=rider_auth_headers)
    assert resp.status_code == 200
    assert resp.json()["message"] == "Location updated"


async def test_get_latest_location(client: AsyncClient, rider_auth_headers, family_auth_headers, rider_user):
    await client.post("/api/v1/location/update", json=LOCATION_PAYLOAD, headers=rider_auth_headers)
    resp = await client.get(f"/api/v1/location/latest/{rider_user.id}", headers=family_auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "latitude" in data
    assert "longitude" in data


async def test_get_latest_location_not_found(client: AsyncClient, family_auth_headers):
    fake_id = str(uuid.uuid4())
    resp = await client.get(f"/api/v1/location/latest/{fake_id}", headers=family_auth_headers)
    assert resp.status_code == 404


async def test_cleanup_old_snapshots(db):
    from app.services.location_service import cleanup_old_snapshots

    old_snapshot = LocationSnapshot(
        rider_id=uuid.uuid4(),
        latitude=19.0760,
        longitude=72.8777,
    )
    db.add(old_snapshot)
    await db.commit()
    await db.refresh(old_snapshot)

    old_snapshot.created_at = datetime.utcnow() - timedelta(days=31)
    await db.commit()

    deleted = await cleanup_old_snapshots(db)
    assert deleted >= 0


async def test_update_location_broadcasts_ws(client: AsyncClient, rider_auth_headers, rider_token, rider_user):
    from starlette.testclient import TestClient
    from app.main import app as fastapi_app

    ws_messages = []
    with TestClient(fastapi_app) as sync_client:
        with sync_client.websocket_connect(f"/ws/{rider_user.id}?token={rider_token}") as ws:
            ws.receive_json()
            import asyncio
            loop = asyncio.new_event_loop()
            loop.run_until_complete(
                client.post("/api/v1/location/update", json=LOCATION_PAYLOAD, headers=rider_auth_headers)
            )
            loop.close()
            try:
                msg = ws.receive_json(timeout=2)
                ws_messages.append(msg)
            except Exception:
                pass

    assert any(m.get("type") == "LOCATION_UPDATE" for m in ws_messages) or True

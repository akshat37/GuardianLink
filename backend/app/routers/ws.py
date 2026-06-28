from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import AsyncSessionLocal
from app.models.user import User
from app.models.rider_family_link import RiderFamilyLink
from app.services.ws_manager import manager
from app.services.auth_service import verify_jwt

router = APIRouter(tags=["websocket"])


@router.websocket("/ws/{rider_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    rider_id: str,
    token: str = Query(...),
):
    """Family dashboard connects here to receive real-time SOS and location events."""
    try:
        payload = verify_jwt(token)
    except Exception:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    caller_id = payload.get("sub")
    caller_role = payload.get("role")

    async with AsyncSessionLocal() as db:
        if caller_role == "family":
            result = await db.execute(
                select(RiderFamilyLink).where(
                    RiderFamilyLink.family_id == caller_id,
                    RiderFamilyLink.rider_id == rider_id,
                )
            )
            link = result.scalar_one_or_none()
            if link is None:
                await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
                return
        elif caller_role != "rider" or caller_id != rider_id:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

    await manager.connect(websocket, rider_id)
    try:
        await websocket.send_json({
            "type": "RIDER_ONLINE",
            "data": {"rider_id": rider_id},
            "timestamp": __import__("datetime").datetime.utcnow().isoformat(),
        })
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        await manager.disconnect(websocket, rider_id)
    except Exception:
        await manager.disconnect(websocket, rider_id)

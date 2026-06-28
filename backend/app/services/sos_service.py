import uuid
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.sos_event import SosEvent
from app.schemas.sos import SosCreate
from app.services.ws_manager import manager


async def create_sos_event(db: AsyncSession, rider_id: uuid.UUID, sos_data: SosCreate) -> SosEvent:
    """Save SOS to DB and broadcast to family dashboard."""
    event = SosEvent(rider_id=rider_id, **sos_data.model_dump())
    db.add(event)
    await db.commit()
    await db.refresh(event)

    await manager.broadcast(str(rider_id), {
        "type": "SOS_ALERT",
        "data": {
            "id": str(event.id),
            "latitude": float(event.latitude),
            "longitude": float(event.longitude),
            "incident_type": event.incident_type,
            "status": event.status,
            "device_battery": event.device_battery,
        },
        "timestamp": event.created_at.isoformat(),
    })
    return event


async def get_sos_history(
    db: AsyncSession, rider_id: uuid.UUID, page: int = 1, limit: int = 20
) -> list[SosEvent]:
    offset = (page - 1) * limit
    result = await db.execute(
        select(SosEvent)
        .where(SosEvent.rider_id == rider_id)
        .order_by(SosEvent.created_at.desc())
        .offset(offset)
        .limit(limit)
    )
    return list(result.scalars().all())


async def resolve_sos_event(
    db: AsyncSession, sos_id: uuid.UUID, rider_id: uuid.UUID
) -> SosEvent:
    result = await db.execute(
        select(SosEvent).where(SosEvent.id == sos_id, SosEvent.rider_id == rider_id)
    )
    event = result.scalar_one_or_none()
    if event is None:
        return None

    event.status = "resolved"
    event.resolved_at = datetime.utcnow()
    await db.commit()
    await db.refresh(event)

    await manager.broadcast(str(rider_id), {
        "type": "SOS_RESOLVED",
        "data": {"id": str(event.id), "status": "resolved"},
        "timestamp": event.resolved_at.isoformat(),
    })
    return event

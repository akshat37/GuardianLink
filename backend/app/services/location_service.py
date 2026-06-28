import uuid
from datetime import datetime, timedelta

from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.location import LocationSnapshot
from app.schemas.location import LocationUpdate
from app.services.ws_manager import manager


async def update_location(
    db: AsyncSession, rider_id: uuid.UUID, location_data: LocationUpdate
) -> LocationSnapshot:
    """Save location snapshot and broadcast to family dashboard."""
    snapshot = LocationSnapshot(rider_id=rider_id, **location_data.model_dump())
    db.add(snapshot)
    await db.commit()
    await db.refresh(snapshot)

    await manager.broadcast(str(rider_id), {
        "type": "LOCATION_UPDATE",
        "data": {
            "latitude": float(snapshot.latitude),
            "longitude": float(snapshot.longitude),
            "battery_level": snapshot.battery_level,
        },
        "timestamp": snapshot.created_at.isoformat(),
    })
    return snapshot


async def get_latest_location(
    db: AsyncSession, rider_id: uuid.UUID
) -> LocationSnapshot | None:
    """Get most recent location snapshot for a rider."""
    result = await db.execute(
        select(LocationSnapshot)
        .where(LocationSnapshot.rider_id == rider_id)
        .order_by(LocationSnapshot.created_at.desc())
        .limit(1)
    )
    return result.scalar_one_or_none()


async def cleanup_old_snapshots(db: AsyncSession) -> int:
    """Delete location_snapshots older than 30 days."""
    cutoff = datetime.utcnow() - timedelta(days=30)
    result = await db.execute(
        delete(LocationSnapshot).where(LocationSnapshot.created_at < cutoff)
    )
    await db.commit()
    return result.rowcount

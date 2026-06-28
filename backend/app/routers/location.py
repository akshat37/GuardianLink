import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import User
from app.schemas.location import LocationUpdate, LocationRead
from app.services import location_service
from app.middleware.auth_middleware import get_current_user

router = APIRouter(prefix="/location", tags=["location"])


@router.post("/update", status_code=200)
async def post_location_update(
    body: LocationUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await location_service.update_location(db, current_user.id, body)
    return {"message": "Location updated"}


@router.get("/latest/{rider_id}", response_model=LocationRead)
async def get_latest_location(
    rider_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != "family" and str(current_user.id) != str(rider_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    snapshot = await location_service.get_latest_location(db, rider_id)
    if snapshot is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No location found for rider")

    return LocationRead(
        latitude=float(snapshot.latitude),
        longitude=float(snapshot.longitude),
        accuracy=float(snapshot.accuracy) if snapshot.accuracy is not None else None,
        battery_level=snapshot.battery_level,
        updated_at=snapshot.created_at,
    )

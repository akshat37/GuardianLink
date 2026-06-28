import uuid
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.database import get_db
from app.models.user import User
from app.schemas.sos import SosCreate, SosRead
from app.services import sos_service
from app.middleware.auth_middleware import get_current_user

router = APIRouter(prefix="/sos", tags=["sos"])
limiter = Limiter(key_func=get_remote_address)


@router.post("", response_model=SosRead, status_code=201)
@limiter.limit("10/minute")
async def create_sos(
    request: Request,
    body: SosCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    event = await sos_service.create_sos_event(db, current_user.id, body)
    return event


@router.get("/history", response_model=list[SosRead])
async def get_sos_history(
    page: int = 1,
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await sos_service.get_sos_history(db, current_user.id, page, limit)


@router.put("/{sos_id}/resolve", response_model=SosRead)
async def resolve_sos(
    sos_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    event = await sos_service.resolve_sos_event(db, sos_id, current_user.id)
    if event is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="SOS event not found")
    return event

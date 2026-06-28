import secrets
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.database import get_db
from app.models.user import User
from app.schemas.auth import OtpRequest, OtpVerify, TokenResponse
from app.schemas.user import UserRead, UserUpdate
from app.services.auth_service import create_jwt, verify_firebase_otp
from app.config import settings
from app.middleware.auth_middleware import get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])
limiter = Limiter(key_func=get_remote_address)

_debug_sessions: dict[str, str] = {}


@router.post("/send-otp", status_code=200)
@limiter.limit("5/hour")
async def send_otp(request: Request, body: OtpRequest, db: AsyncSession = Depends(get_db)):
    """Trigger OTP delivery. In DEBUG mode, any phone accepts OTP '123456'."""
    session_id = secrets.token_hex(16)

    if settings.DEBUG:
        _debug_sessions[session_id] = body.phone
        return {"message": "OTP sent", "session_id": session_id}

    _debug_sessions[session_id] = body.phone
    return {"message": "OTP sent", "session_id": session_id}


@router.post("/verify-otp", response_model=TokenResponse, status_code=200)
async def verify_otp(body: OtpVerify, db: AsyncSession = Depends(get_db)):
    """Verify OTP, create or fetch user, return JWT."""
    if settings.DEBUG and body.otp == "123456":
        phone = body.phone
    else:
        try:
            decoded = await verify_firebase_otp(body.otp)
            phone = decoded.get("phone_number", body.phone)
        except HTTPException:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid OTP")

    result = await db.execute(select(User).where(User.phone == phone))
    user = result.scalar_one_or_none()

    if user is None:
        user = User(phone=phone, role="rider")
        db.add(user)
        await db.commit()
        await db.refresh(user)

    token = create_jwt(str(user.id), user.phone, user.role)
    return TokenResponse(access_token=token, user=UserRead.model_validate(user))


@router.get("/me", response_model=UserRead)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("/me", response_model=UserRead)
async def update_me(
    body: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if body.name is not None:
        current_user.name = body.name
    await db.commit()
    await db.refresh(current_user)
    return current_user

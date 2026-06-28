from datetime import datetime, timedelta
from typing import Optional

from fastapi import HTTPException, status
from jose import JWTError, jwt
import firebase_admin
from firebase_admin import auth as firebase_auth

from app.config import settings


def create_jwt(user_id: str, phone: str, role: str) -> str:
    """Create JWT token."""
    payload = {
        "sub": user_id,
        "phone": phone,
        "role": role,
        "exp": datetime.utcnow() + timedelta(minutes=settings.JWT_EXPIRE_MINUTES),
    }
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def verify_jwt(token: str) -> dict:
    """Decode and validate JWT. Raise HTTPException 401 if invalid."""
    try:
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        user_id: Optional[str] = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        return payload
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")


async def verify_firebase_otp(id_token: str) -> dict:
    """Verify Firebase ID token. Return decoded claims."""
    try:
        decoded = firebase_auth.verify_id_token(id_token)
        return decoded
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Firebase token verification failed: {str(exc)}",
        )


def send_firebase_otp(phone: str) -> str:
    """
    Initiate Firebase phone auth. In production, this is handled client-side.
    Server-side we generate a session identifier for tracking.
    Returns a session_id string.
    """
    import secrets
    return secrets.token_hex(16)

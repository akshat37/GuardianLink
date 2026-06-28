import re
from pydantic import BaseModel, field_validator

from app.schemas.user import UserRead


INDIAN_PHONE_RE = re.compile(r"^\+91[6-9]\d{9}$")


def _normalize_phone(v: str) -> str:
    if not v.startswith("+"):
        v = "+91" + v.lstrip("0")
    if not INDIAN_PHONE_RE.match(v):
        raise ValueError("Must be a valid Indian mobile number (+91XXXXXXXXXX)")
    return v


class OtpRequest(BaseModel):
    phone: str

    @field_validator("phone")
    @classmethod
    def phone_format(cls, v: str) -> str:
        return _normalize_phone(v)


class OtpVerify(BaseModel):
    phone: str
    otp: str
    session_id: str

    @field_validator("phone")
    @classmethod
    def phone_format(cls, v: str) -> str:
        return _normalize_phone(v)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead

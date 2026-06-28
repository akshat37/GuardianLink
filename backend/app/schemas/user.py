import re
import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, field_validator


INDIAN_PHONE_RE = re.compile(r"^\+91[6-9]\d{9}$")


def validate_indian_phone(v: str) -> str:
    if not v.startswith("+"):
        v = "+91" + v.lstrip("0")
    if not INDIAN_PHONE_RE.match(v):
        raise ValueError("Must be a valid Indian mobile number (+91XXXXXXXXXX)")
    return v


class UserRead(BaseModel):
    model_config = {"from_attributes": True}

    id: uuid.UUID
    phone: str
    name: Optional[str]
    role: str
    created_at: datetime


class UserUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=50)


class ContactCreate(BaseModel):
    name: str = Field(min_length=2, max_length=50)
    phone: str
    relationship: Optional[str] = None

    @field_validator("phone")
    @classmethod
    def phone_must_be_indian(cls, v: str) -> str:
        return validate_indian_phone(v)


class ContactRead(BaseModel):
    model_config = {"from_attributes": True}

    id: uuid.UUID
    rider_id: uuid.UUID
    name: str
    phone: str
    relationship: Optional[str]
    created_at: datetime

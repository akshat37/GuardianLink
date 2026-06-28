import uuid
from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, Field


class SosCreate(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    incident_type: Literal["SOS", "CRASH", "OVERDUE", "TEST"]
    device_battery: Optional[int] = Field(None, ge=0, le=100)


class SosRead(BaseModel):
    model_config = {"from_attributes": True}

    id: uuid.UUID
    rider_id: uuid.UUID
    latitude: float
    longitude: float
    incident_type: str
    status: str
    device_battery: Optional[int]
    sms_sent: bool
    created_at: datetime
    resolved_at: Optional[datetime]

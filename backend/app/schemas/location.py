from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class LocationUpdate(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    accuracy: Optional[float] = None
    speed: Optional[float] = None
    battery_level: Optional[int] = Field(None, ge=0, le=100)


class LocationRead(BaseModel):
    model_config = {"from_attributes": True}

    latitude: float
    longitude: float
    accuracy: Optional[float]
    battery_level: Optional[int]
    updated_at: datetime

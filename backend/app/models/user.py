import uuid
from datetime import datetime
from sqlalchemy import String, Boolean, Uuid, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()")
    )
    phone: Mapped[str] = mapped_column(String(15), unique=True, nullable=False, index=True)
    name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    role: Mapped[str] = mapped_column(String(10), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow, server_default=text("now()"))
    updated_at: Mapped[datetime] = mapped_column(
        default=datetime.utcnow, server_default=text("now()"), onupdate=datetime.utcnow
    )

    emergency_contacts: Mapped[list["EmergencyContact"]] = relationship(
        "EmergencyContact", back_populates="rider", cascade="all, delete-orphan"
    )
    sos_events: Mapped[list["SosEvent"]] = relationship(
        "SosEvent", back_populates="rider", cascade="all, delete-orphan"
    )
    location_snapshots: Mapped[list["LocationSnapshot"]] = relationship(
        "LocationSnapshot", back_populates="rider", cascade="all, delete-orphan"
    )

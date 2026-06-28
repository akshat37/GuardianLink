import uuid
from datetime import datetime
from sqlalchemy import ForeignKey, Integer, Numeric, Uuid, text, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class LocationSnapshot(Base):
    __tablename__ = "location_snapshots"
    __table_args__ = (
        Index("ix_location_rider_created", "rider_id", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()")
    )
    rider_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    latitude: Mapped[float] = mapped_column(Numeric(10, 7), nullable=False)
    longitude: Mapped[float] = mapped_column(Numeric(10, 7), nullable=False)
    accuracy: Mapped[float | None] = mapped_column(Numeric(8, 2), nullable=True)
    speed: Mapped[float | None] = mapped_column(Numeric(8, 2), nullable=True)
    battery_level: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow, server_default=text("now()"))

    rider: Mapped["User"] = relationship("User", back_populates="location_snapshots")

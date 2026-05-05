"""
Database models for theft detection and alerts
"""

from sqlalchemy import Column, Integer, String, Float, DateTime, Text
from sqlalchemy.sql import func
from ..db.database import Base


class TheftEvent(Base):
    """Model for storing theft detection events"""
    __tablename__ = "theft_events"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    track_id = Column(Integer, nullable=False, index=True)
    threat_level = Column(String(20), nullable=False)  # low, medium, high
    behavior_type = Column(String(200), nullable=False)  # loitering, concealment, object_interaction
    frame_count = Column(Integer, nullable=True)
    location_id = Column(Integer, nullable=True)  # Optional: link to warehouse location
    frame_snapshot = Column(String(500), nullable=True)  # Optional: path to saved frame
    video_path = Column(String(500), nullable=True, default=None)  # Path to recorded video clip
    status = Column(String(50), default="pending")  # pending, reviewed, false_alarm, confirmed
    notes = Column(Text, nullable=True)
    description = Column(Text, nullable=True)

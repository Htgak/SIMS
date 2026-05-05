"""
Pydantic schemas for theft alert API
"""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class TheftAlertCreate(BaseModel):
    """Schema for creating a new theft alert"""

    track_id: int
    threat_level: str  # low, medium, high
    behavior_type: str
    frame_count: Optional[int] = None
    location_id: Optional[int] = None
    description: Optional[str] = None
    video_path: Optional[str] = None
    screenshot_path: Optional[str] = None


class TheftAlertUpdate(BaseModel):
    """Schema for updating theft alert status"""

    status: Optional[str] = None  # pending, reviewed, false_alarm, confirmed
    notes: Optional[str] = None


class TheftAlertResponse(BaseModel):
    """Schema for theft alert response"""

    id: int
    timestamp: datetime
    track_id: int
    threat_level: str
    behavior_type: str
    frame_count: Optional[int] = None
    location_id: Optional[int] = None
    status: str
    notes: Optional[str] = None
    description: Optional[str] = None
    video_path: Optional[str] = None
    screenshot_path: Optional[str] = None

    class Config:
        from_attributes = True

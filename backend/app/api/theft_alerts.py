"""
API endpoints for theft alert management
"""

from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.api import deps
from backend.app.db.models import TheftEvent
from backend.app.db.schemas.theft_alert import TheftAlertCreate, TheftAlertResponse, TheftAlertUpdate

router = APIRouter()


@router.post("/", response_model=TheftAlertResponse, status_code=201)
def create_theft_alert(
    alert: TheftAlertCreate,
    db: Session = Depends(deps.get_db),
):
    """Create a new theft alert from CV engine."""
    media_path = alert.video_path or alert.screenshot_path

    db_alert = TheftEvent(
        track_id=alert.track_id,
        threat_level=alert.threat_level,
        behavior_type=alert.behavior_type,
        frame_count=alert.frame_count,
        location_id=alert.location_id,
        description=alert.description,
        frame_snapshot=media_path,
        status="pending",
    )

    db.add(db_alert)
    db.commit()
    db.refresh(db_alert)
    return db_alert


@router.get("/", response_model=List[TheftAlertResponse])
def list_theft_alerts(
    skip: int = 0,
    limit: int = 100,
    status: str = None,
    threat_level: str = None,
    db: Session = Depends(deps.get_db),
):
    """List all theft alerts with optional filtering."""
    query = db.query(TheftEvent)

    if status:
        query = query.filter(TheftEvent.status == status)

    if threat_level:
        query = query.filter(TheftEvent.threat_level == threat_level)

    alerts = query.order_by(TheftEvent.timestamp.desc()).offset(skip).limit(limit).all()
    return alerts


@router.get("/{alert_id}", response_model=TheftAlertResponse)
def get_theft_alert(
    alert_id: int,
    db: Session = Depends(deps.get_db),
):
    """Get specific theft alert by ID."""
    alert = db.query(TheftEvent).filter(TheftEvent.id == alert_id).first()

    if not alert:
        raise HTTPException(status_code=404, detail="Theft alert not found")

    return alert


@router.patch("/{alert_id}", response_model=TheftAlertResponse)
def update_theft_alert(
    alert_id: int,
    alert_update: TheftAlertUpdate,
    db: Session = Depends(deps.get_db),
):
    """Update theft alert status (reviewed, false alarm, confirmed)."""
    alert = db.query(TheftEvent).filter(TheftEvent.id == alert_id).first()

    if not alert:
        raise HTTPException(status_code=404, detail="Theft alert not found")

    if alert_update.status:
        alert.status = alert_update.status

    if alert_update.notes:
        alert.notes = alert_update.notes

    db.commit()
    db.refresh(alert)

    return alert


@router.delete("/{alert_id}", status_code=204)
def delete_theft_alert(
    alert_id: int,
    db: Session = Depends(deps.get_db),
):
    """Delete a theft alert (prefer false_alarm status when possible)."""
    alert = db.query(TheftEvent).filter(TheftEvent.id == alert_id).first()

    if not alert:
        raise HTTPException(status_code=404, detail="Theft alert not found")

    db.delete(alert)
    db.commit()

    return None

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from backend.app.db.session import SessionLocal
from backend.app.db.models import (
    InboundShipment, InboundItem, QualityCheck, ShipmentTracking,
    Product, ShipmentStatus, ItemCondition
)

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ========== SCHEMAS ==========

class InboundItemCreate(BaseModel):
    product_id: int
    expected_qty: int

class ASNCreate(BaseModel):
    supplier: str
    vehicle_number: str
    origin_location: str
    expected_arrival: datetime
    items: List[InboundItemCreate]

class LocationUpdate(BaseModel):
    latitude: float
    longitude: float
    status_note: Optional[str] = None

class ReceiveScan(BaseModel):
    product_barcode: str
    received_qty: int
    batch_number: Optional[str] = None
    expiry_date: Optional[datetime] = None
    condition: str = ItemCondition.GOOD

class QualityIssue(BaseModel):
    product_id: int
    issue_type: str
    quantity: int
    notes: Optional[str] = None

# ========== ASN ENDPOINTS ==========

@router.post("/asn")
def create_asn(asn: ASNCreate, db: Session = Depends(get_db)):
    """Create Advance Shipping Notice (Pre-Inbound)"""
    
    # Generate shipment number
    count = db.query(InboundShipment).count()
    shipment_number = f"ASN-{datetime.now().strftime('%Y%m%d')}-{count + 1:04d}"
    
    # Create shipment
    shipment = InboundShipment(
        shipment_number=shipment_number,
        supplier=asn.supplier,
        vehicle_number=asn.vehicle_number,
        origin_location=asn.origin_location,
        expected_arrival=asn.expected_arrival,
        total_items=len(asn.items)
    )
    db.add(shipment)
    db.flush()
    
    # Add items
    for item in asn.items:
        inbound_item = InboundItem(
            shipment_id=shipment.id,
            product_id=item.product_id,
            expected_qty=item.expected_qty
        )
        db.add(inbound_item)
    
    db.commit()
    db.refresh(shipment)
    
    return {
        "shipment_number": shipment.shipment_number,
        "id": shipment.id,
        "status": shipment.status,
        "total_items": shipment.total_items
    }

@router.get("/asn")
def get_shipments(status: Optional[str] = None, db: Session = Depends(get_db)):
    """Get all shipments or filter by status"""
    query = db.query(InboundShipment)
    if status:
        query = query.filter(InboundShipment.status == status)
    return query.order_by(InboundShipment.created_at.desc()).all()

@router.get("/asn/{shipment_id}")
def get_shipment_details(shipment_id: int, db: Session = Depends(get_db)):
    """Get shipment with all items and tracking"""
    shipment = db.query(InboundShipment).filter(InboundShipment.id == shipment_id).first()
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")
    return shipment

# ========== VEHICLE TRACKING ==========

@router.post("/vehicle/{shipment_id}/dispatch")
def dispatch_vehicle(shipment_id: int, db: Session = Depends(get_db)):
    """Mark vehicle as dispatched"""
    shipment = db.query(InboundShipment).filter(InboundShipment.id == shipment_id).first()
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")
    
    shipment.status = ShipmentStatus.DISPATCHED
    shipment.dispatch_time = datetime.utcnow()
    db.commit()
    
    return {"message": "Vehicle dispatched", "status": shipment.status}

@router.post("/vehicle/{shipment_id}/location")
def update_location(shipment_id: int, location: LocationUpdate, db: Session = Depends(get_db)):
    """Update vehicle GPS coordinates"""
    shipment = db.query(InboundShipment).filter(InboundShipment.id == shipment_id).first()
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")
    
    # Update current location
    shipment.current_lat = location.latitude
    shipment.current_lng = location.longitude
    shipment.last_location_update = datetime.utcnow()
    shipment.status = ShipmentStatus.IN_TRANSIT
    
    # Add to tracking history
    tracking = ShipmentTracking(
        shipment_id=shipment_id,
        latitude=location.latitude,
        longitude=location.longitude,
        status_note=location.status_note
    )
    db.add(tracking)
    db.commit()
    
    return {"message": "Location updated", "lat": shipment.current_lat, "lng": shipment.current_lng}

from sqlalchemy.orm import joinedload

@router.get("/vehicle/live")
def get_live_vehicles(db: Session = Depends(get_db)):
    """Get all vehicles currently in transit with their items"""
    return db.query(InboundShipment).options(joinedload(InboundShipment.items).joinedload(InboundItem.product)).filter(
        InboundShipment.status.in_([ShipmentStatus.DISPATCHED, ShipmentStatus.IN_TRANSIT])
    ).all()

# ========== RECEIVING ==========

@router.post("/receiving/{shipment_id}/scan")
def receive_scan(shipment_id: int, scan: ReceiveScan, db: Session = Depends(get_db)):
    """Scan product barcode at dock"""
    shipment = db.query(InboundShipment).filter(InboundShipment.id == shipment_id).first()
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")
    
    # Find product
    product = db.query(Product).filter(Product.barcode == scan.product_barcode).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Find expected item
    item = db.query(InboundItem).filter(
        InboundItem.shipment_id == shipment_id,
        InboundItem.product_id == product.id
    ).first()
    
    if not item:
        raise HTTPException(status_code=400, detail="Product not in this shipment")
    
    # Update received quantity
    item.received_qty += scan.received_qty
    item.batch_number = scan.batch_number
    item.expiry_date = scan.expiry_date
    item.condition = scan.condition
    item.verified = True
    
    shipment.verified_items = db.query(InboundItem).filter(
        InboundItem.shipment_id == shipment_id,
        InboundItem.verified == True
    ).count()
    
    if shipment.verified_items >= shipment.total_items:
        shipment.status = ShipmentStatus.COMPLETED
        shipment.actual_arrival = datetime.utcnow()
    else:
        shipment.status = ShipmentStatus.RECEIVING
    
    db.commit()
    
    return {
        "product": product.name,
        "received": item.received_qty,
        "expected": item.expected_qty,
        "shipment_progress": f"{shipment.verified_items}/{shipment.total_items}"
    }

@router.post("/receiving/{shipment_id}/quality-issue")
def log_quality_issue(shipment_id: int, issue: QualityIssue, db: Session = Depends(get_db)):
    """Log quality issue (damage/mismatch)"""
    quality_check = QualityCheck(
        shipment_id=shipment_id,
        product_id=issue.product_id,
        issue_type=issue.issue_type,
        quantity=issue.quantity,
        notes=issue.notes
    )
    db.add(quality_check)
    db.commit()
    
    return {"message": "Quality issue logged", "issue_type": issue.issue_type}

@router.get("/dashboard/inbound/metrics")
def get_inbound_metrics(db: Session = Depends(get_db)):
    """Get inbound dashboard metrics"""
    today = datetime.utcnow().date()
    
    total_shipments = db.query(InboundShipment).filter(
        InboundShipment.created_at >= today
    ).count()
    
    completed = db.query(InboundShipment).filter(
        InboundShipment.status == ShipmentStatus.COMPLETED,
        InboundShipment.created_at >= today
    ).count()
    
    in_transit = db.query(InboundShipment).filter(
        InboundShipment.status.in_([ShipmentStatus.DISPATCHED, ShipmentStatus.IN_TRANSIT])
    ).count()
    
    quality_issues = db.query(QualityCheck).filter(
        QualityCheck.created_at >= today
    ).count()
    
    return {
        "shipments_today": total_shipments,
        "completed": completed,
        "in_transit": in_transit,
        "quality_issues": quality_issues
    }

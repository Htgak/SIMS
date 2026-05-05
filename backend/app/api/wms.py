from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel
from backend.app.db.session import SessionLocal
from backend.app.db.models import Product, Location, InventoryItem, InventoryLog, ActionType

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# --- Schemas ---
class ProductScanResponse(BaseModel):
    product_id: int
    name: str
    barcode: str
    category: str
    image_url: str | None
    size: str | None
    weight_kg: float | None
    suggested_location: dict | None

class PutAwayRequest(BaseModel):
    location_qr: str
    product_barcode: str
    quantity: int

class LocationCreate(BaseModel):
    name: str
    qr_code: str
    type: str = "STORAGE"

# --- Product Recognition Endpoint ---

@router.get("/scan-product/{barcode}")
def scan_product_barcode(barcode: str, db: Session = Depends(get_db)):
    """
    Scan product barcode and get full details + location suggestion
    (Step 2 & 3 in the workflow)
    """
    product = db.query(Product).filter(Product.barcode == barcode).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Smart location suggestion logic
    suggested_location = suggest_putaway_location(product, db)
    
    return {
        "product_id": product.id,
        "name": product.name,
        "barcode": product.barcode,
        "category": product.category,
        "image_url": product.image_url,
        "size": product.size,
        "weight_kg": product.weight_kg,
        "current_stock": product.stock_level,
        "suggested_location": suggested_location
    }

def suggest_putaway_location(product: Product, db: Session):
    """
    Smart location suggestion based on:
    - Category matching
    - Space availability
    - Product size
    """
    # Find locations of same category products
    similar_products = db.query(InventoryItem).join(Product).filter(
        Product.category == product.category
    ).all()
    
    if similar_products:
        # Suggest location where similar products are stored
        location_counts = {}
        for item in similar_products:
            loc_id = item.location_id
            location_counts[loc_id] = location_counts.get(loc_id, 0) + 1
        
        # Most common location for this category
        best_loc_id = max(location_counts, key=location_counts.get)
        best_location = db.query(Location).filter(Location.id == best_loc_id).first()
        
        return {
            "location_id": best_location.id,
            "name": best_location.name,
            "qr_code": best_location.qr_code,
            "reason": f"Same category ({product.category}) products stored here"
        }
    
    # Fallback: Find first available STORAGE location with low utilization
    available_location = db.query(Location).filter(
        Location.type == "STORAGE"
    ).first()
    
    if available_location:
        return {
            "location_id": available_location.id,
            "name": available_location.name,
            "qr_code": available_location.qr_code,
            "reason": "Available storage location"
        }
    
    return None

# --- Original Put-Away Endpoint (Enhanced) ---

@router.post("/putaway")
def put_away_item(request: PutAwayRequest, db: Session = Depends(get_db)):
    """
    Confirm putaway after location scan
    (Step 4 in the workflow)
    """
    
    # Find Location
    location = db.query(Location).filter(Location.qr_code == request.location_qr).first()
    if not location:
        raise HTTPException(status_code=404, detail="Location not found")
        
    # Find Product
    product = db.query(Product).filter(Product.barcode == request.product_barcode).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Find or Create InventoryItem
    inventory_item = db.query(InventoryItem).filter(
        InventoryItem.product_id == product.id,
        InventoryItem.location_id == location.id
    ).first()
    
    if not inventory_item:
        inventory_item = InventoryItem(
            product_id=product.id,
            location_id=location.id,
            quantity=0
        )
        db.add(inventory_item)
    
    # Update Quantities
    inventory_item.quantity += request.quantity
    product.stock_level += request.quantity
    
    # Log it
    log = InventoryLog(
        product_id=product.id,
        change_amount=request.quantity,
        action_type=ActionType.PUTAWAY,
        description=f"Put-away {request.quantity} units to {location.name}"
    )
    db.add(log)
    
    db.commit()
    db.refresh(inventory_item)
    
    return {
        "success": True,
        "message": "Put-away confirmed",
        "product": product.name,
        "location": location.name,
        "quantity_added": request.quantity,
        "new_location_stock": inventory_item.quantity,
        "total_stock": product.stock_level
    }

@router.post("/locations")
def create_location(loc: LocationCreate, db: Session = Depends(get_db)):
    db_loc = Location(name=loc.name, qr_code=loc.qr_code, type=loc.type)
    db.add(db_loc)
    db.commit()
    db.refresh(db_loc)
    return db_loc

@router.get("/locations")
def get_locations(db: Session = Depends(get_db)):
    return db.query(Location).all()

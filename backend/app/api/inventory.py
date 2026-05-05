from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from pydantic import BaseModel
from backend.app.db.session import SessionLocal
from backend.app.db.models import Product, InventoryItem, Location

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class InventoryItemUpdate(BaseModel):
    quantity: Optional[int] = None
    location_id: Optional[int] = None
    batch_number: Optional[str] = None

@router.get("/detailed")
def get_detailed_inventory(db: Session = Depends(get_db)):
    """Get all inventory items with location details"""
    items = db.query(InventoryItem).all()
    
    result = []
    for item in items:
        result.append({
            "id": item.id,
            "product_id": item.product_id,
            "product_name": item.product.name,
            "product_barcode": item.product.barcode,
            "product_category": item.product.category,
            "product_price": item.product.price,
            "location_id": item.location_id,
            "location_name": item.location.name,
            "location_qr": item.location.qr_code,
            "quantity": item.quantity,
            "batch_number": item.batch_number
        })
    
    return result

@router.get("/summary")
def get_inventory_summary(db: Session = Depends(get_db)):
    """Get summarized inventory by product"""
    products = db.query(Product).all()
    
    result = []
    for product in products:
        # Get all locations for this product
        locations = db.query(InventoryItem).filter(
            InventoryItem.product_id == product.id
        ).all()
        
        location_breakdown = [
            {
                "location": loc.location.name,
                "quantity": loc.quantity,
                "batch": loc.batch_number
            }
            for loc in locations
        ]
        
        result.append({
            "id": product.id,
            "name": product.name,
            "barcode": product.barcode,
            "category": product.category,
            "total_stock": product.stock_level,
            "min_stock": product.min_stock_level,
            "locations": location_breakdown,
            "location_count": len(location_breakdown)
        })
    
    return result

@router.get("/search")
def search_inventory(
    name: Optional[str] = None,
    barcode: Optional[str] = None,
    category: Optional[str] = None,
    location: Optional[str] = None,
    min_qty: Optional[int] = None,
    max_qty: Optional[int] = None,
    db: Session = Depends(get_db)
):
    """Search inventory with multiple filters"""
    query = db.query(InventoryItem).join(Product).join(Location)
    
    if name:
        query = query.filter(Product.name.ilike(f"%{name}%"))
    if barcode:
        query = query.filter(Product.barcode.ilike(f"%{barcode}%"))
    if category:
        query = query.filter(Product.category == category)
    if location:
        query = query.filter(Location.qr_code == location)
    if min_qty is not None:
        query = query.filter(InventoryItem.quantity >= min_qty)
    if max_qty is not None:
        query = query.filter(InventoryItem.quantity <= max_qty)
    
    items = query.all()
    
    result = []
    for item in items:
        result.append({
            "id": item.id,
            "product_id": item.product_id,
            "product_name": item.product.name,
            "product_barcode": item.product.barcode,
            "product_category": item.product.category,
            "product_price": item.product.price,
            "location_id": item.location_id,
            "location_name": item.location.name,
            "location_qr": item.location.qr_code,
            "quantity": item.quantity,
            "batch_number": item.batch_number
        })
    
    return result

@router.put("/{item_id}")
def update_inventory_item(
    item_id: int,
    update_data: InventoryItemUpdate,
    db: Session = Depends(get_db)
):
    """Update inventory item quantity, location, or batch"""
    item = db.query(InventoryItem).filter(InventoryItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    
    old_qty = item.quantity
    
    # Update fields if provided
    if update_data.quantity is not None:
        item.quantity = update_data.quantity
        
        # Update product stock level
        product = item.product
        product.stock_level = product.stock_level - old_qty + update_data.quantity
    
    if update_data.location_id is not None:
        # Verify location exists
        location = db.query(Location).filter(Location.id == update_data.location_id).first()
        if not location:
            raise HTTPException(status_code=404, detail="Location not found")
        item.location_id = update_data.location_id
    
    if update_data.batch_number is not None:
        item.batch_number = update_data.batch_number
    
    db.commit()
    db.refresh(item)
    
    return {
        "id": item.id,
        "product_id": item.product_id,
        "product_name": item.product.name,
        "location_id": item.location_id,
        "location_name": item.location.name,
        "quantity": item.quantity,
        "batch_number": item.batch_number,
        "message": "Inventory item updated successfully"
    }

@router.get("/locations")
def get_all_locations(db: Session = Depends(get_db)):
    """Get all warehouse locations for dropdown"""
    locations = db.query(Location).filter(Location.type == "STORAGE").all()
    return [{"id": loc.id, "name": loc.name, "qr_code": loc.qr_code} for loc in locations]

@router.get("/categories")
def get_all_categories(db: Session = Depends(get_db)):
    """Get unique product categories for filter dropdown"""
    categories = db.query(Product.category).distinct().all()
    return [cat[0] for cat in categories if cat[0]]

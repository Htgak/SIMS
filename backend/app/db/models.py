from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Enum, Boolean, Text
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from backend.app.db.base import Base

class ActionType(str, enum.Enum):
    SALE = "SALE"
    RESTOCK = "RESTOCK"
    THEFT = "THEFT"
    RETURN = "RETURN"
    ADJUSTMENT = "ADJUSTMENT"
    PUTAWAY = "PUTAWAY"
    PICK = "PICK"

class ShipmentStatus(str, enum.Enum):
    CREATED = "CREATED"
    DISPATCHED = "DISPATCHED"
    IN_TRANSIT = "IN_TRANSIT"
    ARRIVED = "ARRIVED"
    RECEIVING = "RECEIVING"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"

class ItemCondition(str, enum.Enum):
    GOOD = "GOOD"
    DAMAGED = "DAMAGED"
    WRONG_SKU = "WRONG_SKU"
    EXPIRED = "EXPIRED"

class Location(Base):
    __tablename__ = "locations"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True)
    qr_code = Column(String, unique=True, index=True)
    type = Column(String, default="STORAGE")
    
    inventory_items = relationship("InventoryItem", back_populates="location")

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    barcode = Column(String, unique=True, index=True, nullable=True)
    category = Column(String, index=True)
    price = Column(Float)
    supplier = Column(String, nullable=True)
    
    # Product details for WMS
    image_url = Column(String, nullable=True)
    size = Column(String, nullable=True)  # e.g., "Small", "Medium", "Large"
    weight_kg = Column(Float, nullable=True)
    
    stock_level = Column(Integer, default=0) 
    min_stock_level = Column(Integer, default=10)

    inventory_items = relationship("InventoryItem", back_populates="product")
    inventory_logs = relationship("InventoryLog", back_populates="product")
    inbound_items = relationship("InboundItem", back_populates="product")

class InventoryItem(Base):
    __tablename__ = "inventory_items"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"))
    location_id = Column(Integer, ForeignKey("locations.id"))
    quantity = Column(Integer, default=0)
    batch_number = Column(String, nullable=True)
    
    product = relationship("Product", back_populates="inventory_items")
    location = relationship("Location", back_populates="inventory_items")

class InventoryLog(Base):
    __tablename__ = "inventory_logs"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"))
    change_amount = Column(Integer)
    action_type = Column(String) 
    timestamp = Column(DateTime, default=datetime.utcnow)
    description = Column(String, nullable=True)

    product = relationship("Product", back_populates="inventory_logs")

# ========== INBOUND/RECEIVING MODELS ==========

class InboundShipment(Base):
    __tablename__ = "inbound_shipments"

    id = Column(Integer, primary_key=True, index=True)
    shipment_number = Column(String, unique=True, index=True)
    supplier = Column(String)
    vehicle_number = Column(String, nullable=True)
    
    origin_location = Column(String, nullable=True)
    origin_lat = Column(Float, nullable=True)  # Origin GPS latitude
    origin_lng = Column(Float, nullable=True)  # Origin GPS longitude
    destination_location = Column(String, default="Warehouse")
    
    dispatch_time = Column(DateTime, nullable=True)
    expected_arrival = Column(DateTime)
    actual_arrival = Column(DateTime, nullable=True)
    
    status = Column(String, default=ShipmentStatus.CREATED)
    
    # GPS tracking
    current_lat = Column(Float, nullable=True)
    current_lng = Column(Float, nullable=True)
    last_location_update = Column(DateTime, nullable=True)
    
    # Metrics
    total_items = Column(Integer, default=0)
    verified_items = Column(Integer, default=0)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    items = relationship("InboundItem", back_populates="shipment")
    tracking_history = relationship("ShipmentTracking", back_populates="shipment")
    quality_checks = relationship("QualityCheck", back_populates="shipment")

class InboundItem(Base):
    __tablename__ = "inbound_items"

    id = Column(Integer, primary_key=True, index=True)
    shipment_id = Column(Integer, ForeignKey("inbound_shipments.id"))
    product_id = Column(Integer, ForeignKey("products.id"))
    
    expected_qty = Column(Integer)
    received_qty = Column(Integer, default=0)
    
    batch_number = Column(String, nullable=True)
    expiry_date = Column(DateTime, nullable=True)
    condition = Column(String, default=ItemCondition.GOOD)
    
    verified = Column(Boolean, default=False)
    
    shipment = relationship("InboundShipment", back_populates="items")
    product = relationship("Product", back_populates="inbound_items")

class QualityCheck(Base):
    __tablename__ = "quality_checks"

    id = Column(Integer, primary_key=True, index=True)
    shipment_id = Column(Integer, ForeignKey("inbound_shipments.id"))
    product_id = Column(Integer, ForeignKey("products.id"))
    
    issue_type = Column(String)  # DAMAGED, WRONG_SKU, EXPIRED, etc.
    quantity = Column(Integer)
    photo_url = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    shipment = relationship("InboundShipment", back_populates="quality_checks")

class ShipmentTracking(Base):
    __tablename__ = "shipment_tracking"

    id = Column(Integer, primary_key=True, index=True)
    shipment_id = Column(Integer, ForeignKey("inbound_shipments.id"))
    
    latitude = Column(Float)
    longitude = Column(Float)
    status_note = Column(String, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    shipment = relationship("InboundShipment", back_populates="tracking_history")

# ========== THEFT DETECTION MODELS ==========

class TheftEvent(Base):
    """Model for storing theft detection events"""
    __tablename__ = "theft_events"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)
    track_id = Column(Integer, nullable=False, index=True)
    threat_level = Column(String, nullable=False)  # low, medium, high
    behavior_type = Column(String, nullable=False)  # loitering, concealment, object_interaction
    frame_count = Column(Integer, nullable=True)
    location_id = Column(Integer, nullable=True)  # Optional: link to warehouse location
    frame_snapshot = Column(String, nullable=True)  # Optional: path to saved frame
    status = Column(String, default="pending")  # pending, reviewed, false_alarm, confirmed
    notes = Column(Text, nullable=True)
    description = Column(Text, nullable=True)

    @property
    def video_path(self):
        """Compatibility alias used by API/Frontend."""
        return self.frame_snapshot

    @property
    def screenshot_path(self):
        """Compatibility alias for screenshot evidence."""
        return self.frame_snapshot


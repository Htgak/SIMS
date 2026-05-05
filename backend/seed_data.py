"""
Updated seed script with product images
Run: python -m backend.seed_data
"""
from backend.app.db.session import SessionLocal
from backend.app.db.models import (
    Product, Location, InventoryItem, InboundShipment, 
    InboundItem, ShipmentStatus, ShipmentTracking, QualityCheck,
    InventoryLog, TheftEvent
)
from datetime import datetime, timedelta

from backend.app.db.base import Base
from backend.app.db.session import engine

def seed_data():
    db = SessionLocal()
    
    print("🌱 Resetting database...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    print("✅ Database schema reset complete")
    
    # Create Products - Indian Grocery/FMCG Inventory
    products = [
        Product(
            name="Amul Milk Tetra Pack", 
            barcode="8901234500012", 
            category="Dairy", 
            price=62, 
            supplier="Amul Ltd",
            image_url="https://www.amul.com/m/products/amul-taaza-homogenised-toned-milk",
            size="1L",
            weight_kg=1.03,
            stock_level=0, 
            min_stock_level=50
        ),
        Product(
            name="Parle-G Biscuits", 
            barcode="8901234500029", 
            category="Snacks", 
            price=45, 
            supplier="Parle Foods",
            image_url="https://www.parleproducts.com/sites/default/files/styles/product_image/public/product-images/parle-g.png",
            size="500g",
            weight_kg=0.5,
            stock_level=0, 
            min_stock_level=100
        ),
        Product(
            name="Tata Salt", 
            barcode="8901234500036", 
            category="Grocery", 
            price=28, 
            supplier="Tata Consumer",
            image_url="https://www.tataconsumer.com/~/media/consumer/salt/tata-salt.png",
            size="1kg",
            weight_kg=1.0,
            stock_level=0, 
            min_stock_level=80
        ),
        Product(
            name="Maggi Noodles", 
            barcode="8901234500043", 
            category="Instant Food", 
            price=92, 
            supplier="Nestle",
            image_url="https://www.maggi.in/sites/default/files/styles/search_result_315_270/public/2M-Masala.png",
            size="560g",
            weight_kg=0.56,
            stock_level=0, 
            min_stock_level=70
        ),
        Product(
            name="Fortune Sunflower Oil", 
            barcode="8901234500050", 
            category="Cooking Oil", 
            price=135, 
            supplier="Adani Wilmar",
            image_url="https://www.fortunefoods.com/images/products/fortune-sunlite.png",
            size="1L",
            weight_kg=0.92,
            stock_level=0, 
            min_stock_level=40
        ),
        Product(
            name="Colgate Toothpaste", 
            barcode="8901234500067", 
            category="Personal Care", 
            price=110, 
            supplier="Colgate",
            image_url="https://www.colgate.com/content/dam/cp-sites/oral-care/oral-care-center/en-in/products-en-in/toothpaste/colgate-total-advanced-health.png",
            size="200g",
            weight_kg=0.2,
            stock_level=0, 
            min_stock_level=60
        ),
        Product(
            name="Dove Soap", 
            barcode="8901234500074", 
            category="Personal Care", 
            price=58, 
            supplier="HUL",
            image_url="https://www.dove.com/content/dam/unilever/dove/india/pack_shot/1067423-383194-png.png",
            size="100g",
            weight_kg=0.1,
            stock_level=0, 
            min_stock_level=90
        ),
        Product(
            name="Pepsi Bottle", 
            barcode="8901234500081", 
            category="Beverage", 
            price=55, 
            supplier="PepsiCo",
            image_url="https://www.pepsico.com/images/default-source/products-brands/pepsi_12oz.png",
            size="1.25L",
            weight_kg=1.25,
            stock_level=0, 
            min_stock_level=60
        ),
        Product(
            name="Aashirvaad Atta", 
            barcode="8901234500098", 
            category="Grocery", 
            price=285, 
            supplier="ITC",
            image_url="https://www.itcportal.com/about-itc/images/aashirvaad-atta.png",
            size="5kg",
            weight_kg=5.0,
            stock_level=0, 
            min_stock_level=30
        ),
        Product(
            name="Lays Chips", 
            barcode="8901234500104", 
            category="Snacks", 
            price=35, 
            supplier="PepsiCo",
            image_url="https://www.lays.com/sites/lays.com/files/2021-06/lays-classic.png",
            size="90g",
            weight_kg=0.09,
            stock_level=0, 
            min_stock_level=100
        ),
    ]
    
    for p in products:
        db.add(p)
    db.commit()
    print(f"✅ Created {len(products)} products with images")
    
    # Create Locations - Row-Column Grid Layout
    locations = [
        Location(name="Row-1 Col-1", qr_code="R1-C1", type="STORAGE"),
        Location(name="Row-1 Col-2", qr_code="R1-C2", type="STORAGE"),
        Location(name="Row-2 Col-1", qr_code="R2-C1", type="STORAGE"),
        Location(name="Row-2 Col-2", qr_code="R2-C2", type="STORAGE"),
        Location(name="Row-3 Col-1", qr_code="R3-C1", type="STORAGE"),
        Location(name="Row-3 Col-2", qr_code="R3-C2", type="STORAGE"),
        Location(name="Row-4 Col-1", qr_code="R4-C1", type="STORAGE"),
        Location(name="Row-4 Col-2", qr_code="R4-C2", type="STORAGE"),
        Location(name="Row-5 Col-1", qr_code="R5-C1", type="STORAGE"),
        Location(name="Row-5 Col-2", qr_code="R5-C2", type="STORAGE"),
        Location(name="Dock-1", qr_code="DOCK-001", type="DOCK"),
        Location(name="Packing-Area-1", qr_code="PACK-001", type="PACKING"),
    ]
    
    for loc in locations:
        db.add(loc)
    db.commit()
    print(f"✅ Created {len(locations)} locations")
    
    # Create Inventory Items (stock in locations) - Match user's data table
    inventory_items = [
        InventoryItem(product_id=1, location_id=1, quantity=120, batch_number="BATCH-FEB-001"),  # Amul Milk @ R1-C1
        InventoryItem(product_id=2, location_id=2, quantity=300, batch_number="BATCH-FEB-002"),  # Parle-G @ R1-C2
        InventoryItem(product_id=3, location_id=3, quantity=200, batch_number="BATCH-FEB-003"),  # Tata Salt @ R2-C1
        InventoryItem(product_id=4, location_id=4, quantity=180, batch_number="BATCH-FEB-004"),  # Maggi @ R2-C2
        InventoryItem(product_id=5, location_id=5, quantity=90, batch_number="BATCH-FEB-005"),   # Fortune Oil @ R3-C1
        InventoryItem(product_id=6, location_id=6, quantity=160, batch_number="BATCH-FEB-006"),  # Colgate @ R3-C2
        InventoryItem(product_id=7, location_id=7, quantity=240, batch_number="BATCH-FEB-007"),  # Dove Soap @ R4-C1
        InventoryItem(product_id=8, location_id=8, quantity=150, batch_number="BATCH-FEB-008"),  # Pepsi @ R4-C2
        InventoryItem(product_id=9, location_id=9, quantity=70, batch_number="BATCH-FEB-009"),   # Aashirvaad Atta @ R5-C1
        InventoryItem(product_id=10, location_id=10, quantity=260, batch_number="BATCH-FEB-010"), # Lays @ R5-C2
    ]
    
    for item in inventory_items:
        db.add(item)
    
    # Update product stock levels to match inventory
    products[0].stock_level = 120   # Amul Milk
    products[1].stock_level = 300   # Parle-G
    products[2].stock_level = 200   # Tata Salt
    products[3].stock_level = 180   # Maggi
    products[4].stock_level = 90    # Fortune Oil
    products[5].stock_level = 160   # Colgate
    products[6].stock_level = 240   # Dove
    products[7].stock_level = 150   # Pepsi
    products[8].stock_level = 70    # Aashirvaad (Above minimum)
    products[9].stock_level = 260   # Lays
    
    db.commit()
    print(f"✅ Created {len(inventory_items)} inventory items")
    
    # Create a Single, Multi-Brand Inbound Shipment - Focus: Bangalore -> Khammam
    demo_shipment = InboundShipment(
        shipment_number="SHP-1001",
        supplier="Express Joint Logistics (Amul, Nestle, Tata, PepsiCo)",
        vehicle_number="TS-04-AX-8899",
        origin_location="Bangalore, Karnataka",
        origin_lat=12.9716,
        origin_lng=77.5946,
        destination_location="Khammam, Telangana",
        dispatch_time=datetime.utcnow() - timedelta(hours=2),
        expected_arrival=datetime.utcnow() + timedelta(hours=6),
        status=ShipmentStatus.IN_TRANSIT,
        current_lat=15.8281,  # Near Kurnool (between BLR and HYD/Khammam)
        current_lng=78.0373,
        total_items=1200
    )
    db.add(demo_shipment)
    db.flush() # Get ID

    # Add Multi-Brand Items to this shipment
    inbound_items = [
        InboundItem(shipment_id=demo_shipment.id, product_id=1, expected_qty=300),  # Amul
        InboundItem(shipment_id=demo_shipment.id, product_id=3, expected_qty=400),  # Tata
        InboundItem(shipment_id=demo_shipment.id, product_id=4, expected_qty=250),  # Nestle
        InboundItem(shipment_id=demo_shipment.id, product_id=10, expected_qty=250), # PepsiCo (Lays)
    ]
    
    for item in inbound_items:
        db.add(item)
    
    db.commit()
    print(f"✅ Created Single Multi-Brand Inbound Shipment: {demo_shipment.shipment_number}")
    
    print("✨ Database seeding complete with product images!")
    db.close()

if __name__ == "__main__":
    seed_data()

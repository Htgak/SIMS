import sys
import os
from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import sessionmaker

# Add current directory to path to import settings
sys.path.append(os.getcwd())

try:
    from backend.app.core.config import settings
    db_uri = settings.SQLALCHEMY_DATABASE_URI
except ImportError:
    # Manual fallback if import fails
    db_uri = "postgresql://postgres:avanik5524R@db.rjetoirpjyvcnocwgasn.supabase.co:5432/postgres"

print(f"Testing DB Connection to: {db_uri.split('@')[-1]}")

try:
    engine = create_engine(db_uri)
    connection = engine.connect()
    print("✅ Database Connection: SUCCESS")
    
    inspector = inspect(engine)
    tables = inspector.get_table_names()
    
    print(f"\nFound {len(tables)} tables:")
    for table in tables:
        print(f" - {table}")
    
    required_tables = ["products", "locations", "inventory_items", "theft_events"]
    missing = [t for t in required_tables if t not in tables]
    
    if missing:
        print(f"\n⚠️ Missing system tables: {', '.join(missing)}")
        print("Suggestion: Run the schema initialization script.")
    else:
        print("\n✅ All core system tables are present.")

    connection.close()
except Exception as e:
    print(f"❌ Database Connection: FAILED\nError: {e}")

"""
Database migration script to add theft_events table
Run this after integration to update the database schema
"""

import sys
import os

# Add parent directory to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from backend.app.db.base import Base
from backend.app.db.session import engine
from backend.app.db.models import TheftEvent  # Import to register the model


def create_theft_events_table():
    """
    Create the theft_events table in the database
    """
    print("Creating theft_events table...")
    
    try:
        # This will create only tables that don't exist yet
        Base.metadata.create_all(bind=engine)
        print("✓ theft_events table created successfully!")
        print("\nTable schema:")
        print("  - id: Primary key")
        print("  - timestamp: Event time")
        print("  - track_id: Person tracking ID")
        print("  - threat_level: low/medium/high")
        print("  - behavior_type: Detected behaviors")
        print("  - frame_count: Frame number")
        print("  - location_id: Optional warehouse location")
        print("  - frame_snapshot: Optional image path")
        print("  - status: pending/reviewed/false_alarm/confirmed")
        print("  - notes: Staff notes")
        print("  - description: Event description")
        
    except Exception as e:
        print(f"❌ Error creating table: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    create_theft_events_table()

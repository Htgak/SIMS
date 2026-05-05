"""
Database migration script to add video_path column to theft_events table
Run this to add video recording support
"""

import sys
import os

# Add parent directory to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from backend.app.db.session import engine
from sqlalchemy import text


def add_video_path_column():
    """
    Add video_path column to theft_events table for storing video recordings
    """
    print("Adding video_path column to theft_events table...")
    
    try:
        with engine.connect() as connection:
            # Check if column already exists
            result = connection.execute(text("PRAGMA table_info(theft_events)"))
            columns = [row[1] for row in result]
            
            if 'video_path' in columns:
                print("✓ video_path column already exists!")
                return
            
            # Add the new column
            connection.execute(text(
                "ALTER TABLE theft_events ADD COLUMN video_path VARCHAR(500)"
            ))
            connection.commit()
            
            print("✓ video_path column added successfully!")
            print("\nColumn details:")
            print("  - video_path: VARCHAR(500)")
            print("  - Stores filename of recorded theft video clips")
            print("  - Nullable (not all alerts may have videos)")
            
    except Exception as e:
        print(f"❌ Error adding column: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    add_video_path_column()

import random
import pandas as pd
from datetime import datetime, timedelta
from backend.app.db.session import SessionLocal
from backend.app.db.models import Product, InventoryLog, ActionType
from backend.app.ml.model import train_model
import os

def seed_data():
    db = SessionLocal()
    try:
        products = db.query(Product).all()
        if not products:
            print("No products found. Please add some products in the Product Catalog first.")
            return

        print(f"Seeding ML data for {len(products)} products...")
        
        sales_records = []
        today = datetime.now()
        
        # Generate 60 days of history
        for i in range(60, 0, -1):
            date = today - timedelta(days=i)
            
            for product in products:
                # Random units sold (5 to 30 per day)
                units_sold = random.randint(5, 35)
                
                # Add to DB logs
                log = InventoryLog(
                    product_id=product.id,
                    change_amount=-units_sold,
                    action_type="SALE",
                    timestamp=date,
                    description="Simulated daily sale for ML training"
                )
                db.add(log)
                
                # Add to CSV list for XGBoost training
                sales_records.append({
                    "product_id": product.id,
                    "price": product.price if product.price else 10.0,
                    "units_sold": units_sold,
                    "day_of_week": date.weekday(),
                    "month": date.month
                })
        
        db.commit()
        print("Inventory logs seeded in Supabase.")

        # Save to CSV for the ML trainer
        csv_path = "backend/app/ml/dummy_sales.csv"
        df = pd.DataFrame(sales_records)
        df.to_csv(csv_path, index=False)
        print(f"CSV data saved to {csv_path}")

        # Train the model
        print("Training XGBoost model...")
        train_model(csv_path)
        print("ML Model training complete.")

    finally:
        db.close()

if __name__ == "__main__":
    seed_data()

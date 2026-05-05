import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import random

def generate_dummy_sales_data(num_products=10, days=365):
    """
    Generates synthetic sales data for a given number of products over a period.
    Features: Date, ProductID, Category, Price, Season (proxy by month), Holiday, Units_Sold
    """
    data = []
    
    categories = ["Electronics", "Clothing", "Home", "Groceries"]
    base_prices = {i: round(random.uniform(10, 500), 2) for i in range(1, num_products + 1)}
    prod_cats = {i: random.choice(categories) for i in range(1, num_products + 1)}

    start_date = datetime.now() - timedelta(days=days)

    for i in range(days):
        current_date = start_date + timedelta(days=i)
        is_weekend = current_date.weekday() >= 5
        month = current_date.month

        for prod_id in range(1, num_products + 1):
            price = base_prices[prod_id]
            
            # Seasonal factor (Higher in Dec, lower in Feb)
            season_factor = 1.0
            if month == 12: season_factor = 1.5
            if month == 2: season_factor = 0.8
            
            # Random noise + Weekend spike
            demand = int(np.random.poisson(10) * season_factor)
            if is_weekend:
                demand = int(demand * 1.2)
            
            # Add some anomalies
            if random.random() < 0.01:
                demand *= 3 # Random viral spike
            
            data.append({
                "date": current_date.strftime("%Y-%m-%d"),
                "product_id": prod_id,
                "category": prod_cats[prod_id],
                "price": price,
                "day_of_week": current_date.weekday(),
                "month": month,
                "units_sold": demand
            })

    df = pd.DataFrame(data)
    return df

if __name__ == "__main__":
    df = generate_dummy_sales_data()
    print(df.head())
    df.to_csv("backend/app/ml/dummy_sales.csv", index=False)

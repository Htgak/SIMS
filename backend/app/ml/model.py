import pandas as pd
import xgboost as xgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error
import joblib
import os

MODEL_PATH = "backend/app/ml/model.json"
_MODEL = None

def get_model():
    global _MODEL
    if _MODEL is None:
        if os.path.exists(MODEL_PATH):
            _MODEL = xgb.XGBRegressor()
            _MODEL.load_model(MODEL_PATH)
    return _MODEL

def train_model(data_path="backend/app/ml/dummy_sales.csv"):
    if not os.path.exists(data_path):
        print("Data file not found. Run data_generator.py first.")
        return None

    df = pd.read_csv(data_path)
    
    # Feature Engineering
    # Target: Predict next day sales? Or simple regression on current day features?
    # Let's do simple regression for 'units_sold' based on date features for now.
    # In real world, we'd add lag features (sales_yesterday, sales_last_week).
    
    X = df[["product_id", "price", "day_of_week", "month"]]
    y = df["units_sold"]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    model = xgb.XGBRegressor(objective='reg:squarederror', n_estimators=100)
    model.fit(X_train, y_train)

    preds = model.predict(X_test)
    mae = mean_absolute_error(y_test, preds)
    print(f"Model Trained. MAE: {mae}")

    model.save_model(MODEL_PATH)
    return model

def predict_demand(product_id: int, price: float, date_obj):
    model = get_model()
    if model is None:
        return 0

    # Prepare input
    # Needs to match training columns: product_id, price, day_of_week, month
    input_data = pd.DataFrame([{
        "product_id": product_id,
        "price": price,
        "day_of_week": date_obj.weekday(),
        "month": date_obj.month
    }])

    pred = model.predict(input_data)
    return max(0, int(pred[0]))

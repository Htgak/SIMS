from fastapi import APIRouter
from pydantic import BaseModel
from datetime import datetime, timedelta
from backend.app.ml.model import predict_demand

router = APIRouter()

class PredictionRequest(BaseModel):
    product_id: int
    price: float

class PredictionResponse(BaseModel):
    product_id: int
    predicted_sales_next_7_days: int
    reorder_recommended: bool

@router.post("/predict", response_model=PredictionResponse)
def get_prediction(request: PredictionRequest):
    # Predict for next 7 days
    total_predicted = 0
    today = datetime.now()
    
    for i in range(1, 8):
        future_date = today + timedelta(days=i)
        pred = predict_demand(request.product_id, request.price, future_date)
        total_predicted += pred

    # Simple logic: If predicted demand > threshold (e.g., 20), recommend reorder
    reorder = total_predicted > 20

    return {
        "product_id": request.product_id,
        "predicted_sales_next_7_days": total_predicted,
        "reorder_recommended": reorder
    }

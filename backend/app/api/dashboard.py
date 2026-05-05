from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from typing import List, Dict, Any

from backend.app.api import deps
from backend.app.db.models import Product, InventoryLog, InboundShipment, InboundItem
from backend.app.ml.model import predict_demand

router = APIRouter()

@router.get("/all-stats")
def get_dashboard_stats(db: Session = Depends(deps.get_db)):
    """Get all aggregated stats for the dashboard in one call"""
    
    # 1. Basic Stats
    products = db.query(Product).all()
    total_products = len(products)
    total_stock = sum(p.stock_level for p in products)
    low_stock_alerts = len([p for p in products if p.stock_level <= p.min_stock_level])
    
    # 2. Top Selling Products (using InventoryLog ActionType.SALE)
    # Correcting for the fact that SALE might not be a string literal in the DB
    top_selling = (
        db.query(Product.name, func.sum(func.abs(InventoryLog.change_amount)).label("total_sold"))
        .join(InventoryLog)
        .filter(InventoryLog.action_type == "SALE")
        .group_by(Product.id)
        .order_by(func.sum(func.abs(InventoryLog.change_amount)).desc())
        .limit(5)
        .all()
    )
    
    top_selling_list = [{"name": name, "total_sold": int(sold)} for name, sold in top_selling]

    # 3. ML Forecast Data (Next 7 Days)
    forecast_data = []
    today = datetime.now()
    
    # We'll aggregate predictions across all products for a "Global Warehouse Demand" forecast
    for i in range(0, 7):
        target_date = today + timedelta(days=i)
        day_label = target_date.strftime("%a")
        
        daily_total_prediction = 0
        for p in products:
            # For forecast, we use the product's price or a default if not set
            p_price = p.price if p.price else 10.0
            daily_total_prediction += predict_demand(p.id, p_price, target_date)
            
        forecast_data.append({"date": day_label, "value": daily_total_prediction})

    # 4. Smart Restock Recommendations
    recommendations = []
    for p in products:
        # Predict demand for next 7 days
        seven_day_demand = 0
        p_price = p.price if p.price else 10.0
        for i in range(1, 8):
            future_date = today + timedelta(days=i)
            seven_day_demand += predict_demand(p.id, p_price, future_date)
        
        # If current stock is less than predicted 7-day demand with 20% safety buffer
        safety_buffer = 1.2
        required_stock = int(seven_day_demand * safety_buffer)
        
        if p.stock_level < required_stock or p.stock_level <= p.min_stock_level:
            recommendations.append({
                "product_id": p.id,
                "name": p.name,
                "current_stock": p.stock_level,
                "predicted_demand_7d": seven_day_demand,
                "recommended_restock": max(0, required_stock - p.stock_level + 10),
                "priority": "High" if p.stock_level <= p.min_stock_level else "Medium"
            })

    # 5. Recent Activity (Actual logs)
    recent_logs = (
        db.query(InventoryLog)
        .order_by(InventoryLog.timestamp.desc())
        .limit(5)
        .all()
    )
    activity_items = []
    for log in recent_logs:
        # Format time ago (simplified)
        activity_items.append({
            "label": f"{log.action_type}: {log.product.name} ({log.change_amount})",
            "time": log.timestamp.strftime("%H:%M"),
            "color": "#79E19B" if log.change_amount > 0 else "#ef4444"
        })

    return {
        "summary": {
            "total_products": total_products,
            "total_stock": total_stock,
            "low_stock_alerts": low_stock_alerts,
            "system_status": "Active"
        },
        "top_selling": top_selling_list,
        "forecast": forecast_data,
        "recommendations": recommendations[:5], # Top 5 urgent
        "activity": activity_items
    }

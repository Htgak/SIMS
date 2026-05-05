from fastapi import APIRouter
from backend.app.api import products, inventory, predictions, wms, inbound, camera, theft_alerts, dashboard

api_router = APIRouter()
api_router.include_router(products.router, prefix="/products", tags=["products"])
api_router.include_router(inventory.router, prefix="/inventory", tags=["inventory"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])
api_router.include_router(predictions.router, prefix="/ml", tags=["machine-learning"])
api_router.include_router(wms.router, prefix="/wms", tags=["warehouse-management"])
api_router.include_router(inbound.router, prefix="/inbound", tags=["inbound-receiving"])
api_router.include_router(camera.router, prefix="/camera", tags=["security-camera"])
api_router.include_router(theft_alerts.router, prefix="/theft-alerts", tags=["theft-detection"])

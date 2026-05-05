from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import socketio
from backend.app.core.config import settings
from backend.app.api.api import api_router
from backend.app.db.base import Base
from backend.app.db.session import engine
from backend.app.services.tracking_service import TrackingService
import os

# Create tables on startup
Base.metadata.create_all(bind=engine)

# Create a Socket.IO ASYNC server
sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')
socket_app = socketio.ASGIApp(sio)

# Initialize Tracking Service
tracking_service = TrackingService(sio)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.PROJECT_VERSION,
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# Set all CORS enabled origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Socket.IO to FastAPI
app.mount("/socket.io", socket_app)

# Mount static file directory for video recordings
recordings_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "recordings")
if not os.path.exists(recordings_dir):
    os.makedirs(recordings_dir)
app.mount("/recordings", StaticFiles(directory=recordings_dir), name="recordings")

# Mount static file directory for threat screenshots captured by CV engine
screenshots_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "threat_screenshots")
if not os.path.exists(screenshots_dir):
    os.makedirs(screenshots_dir)
app.mount("/threat_screenshots", StaticFiles(directory=screenshots_dir), name="threat_screenshots")

app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    return {"message": "Welcome to Smart Inventory AI API"}

# Basic SIO events
@sio.event
async def connect(sid, environ):
    print(f"Socket connected: {sid}")
    # Auto-start simulation for the single multi-brand shipment to Khammam
    await tracking_service.start_simulation("SHP-1001", "Bangalore", "Khammam, Telangana")

@sio.event
async def disconnect(sid):
    print(f"Socket disconnected: {sid}")

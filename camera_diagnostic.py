"""
Test if stream is serving frames - logs every frame served
"""
from fastapi import FastAPI
from fastapi.responses import StreamingResponse, Response
from fastapi.middleware.cors import CORSMiddleware
import cv2
import uvicorn
import base64

app = FastAPI()

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def generate_mjpeg():
    """MJPEG stream generator"""
    cap = cv2.VideoCapture(0)
    
    if not cap.isOpened():
        print("ERROR: Camera not available!")
        return
    
    print(">> Camera opened, starting MJPEG stream...")
    frame_count = 0
    
    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                print("!! Failed to read frame")
                break
            
            # Encode as JPEG
            ret, buffer = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 70])
            if not ret:
                print("!! Failed to encode frame")
                continue
            
            frame_bytes = buffer.tobytes()
            frame_count += 1
            
            if frame_count == 1:
                print(f">> First frame served: {len(frame_bytes)} bytes")
            elif frame_count % 30 == 0:
                print(f">> Streamed {frame_count} frames (size: {len(frame_bytes)} bytes)")
            
            yield (b'--frame\r\n'
                   b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
    finally:
        cap.release()
        print(f">> Stream ended. Total frames: {frame_count}")

@app.get("/mjpeg-stream")
def mjpeg_stream():
    """MJPEG multipart stream"""
    print("==> MJPEG stream endpoint called")
    return StreamingResponse(
        generate_mjpeg(),
        media_type="multipart/x-mixed-replace; boundary=frame"
    )

@app.get("/single-frame")
def single_frame():
    """Get a single JPEG frame"""
    print("==> Single frame endpoint called")
    cap = cv2.VideoCapture(0)
    
    if not cap.isOpened():
        return {"error": "Camera not available"}
    
    ret, frame = cap.read()
    cap.release()
    
    if not ret:
        return {"error": "Failed to read frame"}
    
    ret, buffer = cv2.imencode('.jpg', frame)
    if not ret:
        return {"error": "Failed to encode"}
    
    print(f">> Serving single frame: {len(buffer.tobytes())} bytes")
    return Response(content=buffer.tobytes(), media_type="image/jpeg")

@app.get("/")
def root():
    return {
        "message": "Camera Diagnostic Server",
        "endpoints": {
            "mjpeg_stream": "http://localhost:8001/mjpeg-stream",
            "single_frame": "http://localhost:8001/single-frame"
        },
        "instructions": [
            "1. Open http://localhost:8001/single-frame to test if single frame loads",
            "2. Open http://localhost:8001/mjpeg-stream to test if stream works",
            "3. Check terminal for frame count logs"
        ]
    }

if __name__ == "__main__":
    print("=" * 60)
    print(" CAMERA DIAGNOSTIC SERVER")
    print("=" * 60)
    print("\nStarting on http://localhost:8001")
    print("\nTest URLs:")
    print("  1. http://localhost:8001/single-frame  <- Single JPEG")
    print("  2. http://localhost:8001/mjpeg-stream  <- MJPEG Stream")
    print("\nWatch terminal for frame serving logs...")
    print("=" * 60)
    uvicorn.run(app, host="0.0.0.0", port=8001, log_level="error")

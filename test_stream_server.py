"""
Direct test of the camera stream endpoint
Run this while the backend is running
"""
from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
import cv2
import uvicorn

app = FastAPI()

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def generate():
    """Simple frame generator"""
    cap = cv2.VideoCapture(0)
    
    if not cap.isOpened():
        print("ERROR: Camera not available!")
        return
    
    print("Camera opened, starting stream...")
    frame_count = 0
    
    while True:
        ret, frame = cap.read()
        if not ret:
            print("Failed to read frame")
            break
        
        # Encode
        ret, buffer = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 70])
        if not ret:
            continue
        
        frame_bytes = buffer.tobytes()
        frame_count += 1
        
        if frame_count % 30 == 0:
            print(f"Streamed {frame_count} frames...")
        
        yield (b'--frame\r\n'
               b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
    
    cap.release()

@app.get("/test-stream")
def test_stream():
    """Test camera stream"""
    return StreamingResponse(
        generate(),
        media_type="multipart/x-mixed-replace; boundary=frame"
    )

@app.get("/")
def root():
    return {"message": "Camera test server running", "endpoint": "/test-stream"}

if __name__ == "__main__":
    print("Starting test camera server on http://localhost:8001")
    print("Open http://localhost:8001/test-stream in browser to see stream")
    uvicorn.run(app, host="0.0.0.0", port=8001)

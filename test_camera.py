"""
Test camera stream endpoint directly
"""
import cv2
import sys
import os

# Add project root to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

print("=" * 60)
print(" CAMERA STREAM TEST")
print("=" * 60)

# Test 1: Can we open the camera?
print("\n[Test 1] Opening camera 0...")
cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("❌ FAILED: Camera 0 is not available")
    print("\nPossible issues:")
    print("  - No camera connected")
    print("  - Camera is being used by another application")
    print("  - Permissions issue")
    sys.exit(1)

print("✓ Camera opened successfully")

# Test 2: Can we read frames?
print("\n[Test 2] Reading test frame...")
ret, frame = cap.read()

if not ret:
    print("❌ FAILED: Cannot read frames from camera")
    cap.release()
    sys.exit(1)

print(f"✓ Frame read successfully: {frame.shape}")

# Test 3: Can we encode as JPEG?
print("\n[Test 3] Encoding frame as JPEG...")
ret, buffer = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 80])

if not ret:
    print("❌ FAILED: Cannot encode frame as JPEG")
    cap.release()
    sys.exit(1)

print(f"✓ JPEG encoding successful: {len(buffer.tobytes())} bytes")

cap.release()

print("\n" + "=" * 60)
print(" ✓ ALL TESTS PASSED - Camera is working!")
print("=" * 60)
print("\nThe camera hardware is functional.")
print("If the stream still doesn't work, the issue is in:")
print("  1. Backend API routing")
print("  2. CORS configuration")
print("  3. Frontend image loading")

"""
Minimal camera stream test - saves a test frame
"""
import cv2

print("Opening camera...")
cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("ERROR: Camera not available")
else:
    print("Camera OK: Reading frame...")
    ret, frame = cap.read()
    
    if ret:
        # Save test frame
        cv2.imwrite("test_frame.jpg", frame)
        print(f"SUCCESS: Frame captured ({frame.shape})")
        print("Saved as: test_frame.jpg")
    else:
        print("ERROR: Cannot read frame")
    
    cap.release()

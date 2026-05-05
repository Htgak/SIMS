import cv2
import os
import sys

def test_camera_backends():
    print(f"Python Version: {sys.version}")
    print(f"OpenCV Version: {cv2.__version__}")
    
    backends = [
        ("Default", cv2.CAP_ANY),
        ("DSHOW", cv2.CAP_DSHOW),
        ("MSMF", cv2.CAP_MSMF)
    ]
    
    found_any = False
    
    for name, backend in backends:
        print(f"\n--- Testing Backend: {name} ---")
        for i in range(5):
            print(f"Scanning Index {i}...", end=" ", flush=True)
            try:
                cap = cv2.VideoCapture(i, backend)
                if cap.isOpened():
                    ret, frame = cap.read()
                    if ret:
                        w = cap.get(cv2.CAP_PROP_FRAME_WIDTH)
                        h = cap.get(cv2.CAP_PROP_FRAME_HEIGHT)
                        print(f"SUCCESS! Resolution: {w}x{h}")
                        found_any = True
                    else:
                        print("OPENED but failed to read frame.")
                    cap.release()
                else:
                    print("Failed to open.")
            except Exception as e:
                print(f"Error: {e}")
                
    if not found_any:
        print("\n!!! NO CAMERAS DETECTED !!!")
        print("Please check Windows Privacy Settings: Privacy & Security > Camera > Let desktop apps access your camera.")

if __name__ == "__main__":
    test_camera_backends()

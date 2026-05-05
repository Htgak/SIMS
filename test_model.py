import cv2
import os
import torch
try:
    from rfdetr import RFDETRNano
    print("rfdetr imported successfully")
except ImportError:
    print("Failed to import rfdetr")
    exit(1)

model = RFDETRNano()
print(f"Model initialized: {type(model)}")

# Load a test frame if it exists, otherwise create a dummy one
if os.path.exists('test_frame.jpg'):
    frame = cv2.imread('test_frame.jpg')
    print("Loaded test_frame.jpg")
else:
    import numpy as np
    frame = np.zeros((640, 640, 3), dtype=np.uint8)
    print("Created dummy frame")

rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
results = model.predict(rgb)

print(f"Results type: {type(results)}")
if isinstance(results, list):
    print(f"Results length: {len(results)}")
    if len(results) > 0:
        first = results[0]
        print(f"First element type: {type(first)}")
        print(f"First element dir: {dir(first)}")
        try:
            print(f"First element dict: {first.__dict__}")
        except:
            print("First element has no __dict__")
        
        # Check for specific attributes used in detector.py
        for attr in ['xyxy', 'class_id', 'confidence', 'boxes', 'labels', 'scores']:
            if hasattr(first, attr):
                val = getattr(first, attr)
                print(f"Has attribute '{attr}': {type(val)}")
                print(f"  Value (first 2): {val[0][:2] if len(val) > 0 else 'Empty'}")
                if attr == 'xyxy' and len(val) > 0:
                    x1, y1, x2, y2 = val[0]
                    print(f"  Coordinates: x1={x1}, y1={y1}, x2={x2}, y2={y2}")
            else:
                print(f"Does NOT have attribute '{attr}'")
else:
    print(f"Results Content: {results}")

if hasattr(model, 'class_names'):
    print(f"Model class_names: {model.class_names}")
else:
    print("Model has no class_names attribute")

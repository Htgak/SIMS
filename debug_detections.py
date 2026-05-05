import cv2
import numpy as np
import os
from rfdetr import RFDETRNano
import supervision as sv

def test():
    model = RFDETRNano()
    print(f"Model Class Names: {model.class_names[:10]}...")
    
    if not os.path.exists('test_frame.jpg'):
        print("test_frame.jpg not found")
        return
        
    frame = cv2.imread('test_frame.jpg')
    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    
    # Run prediction with very low threshold
    results = model.predict(rgb, threshold=0.01)
    detections = results[0] if isinstance(results, list) else results
    
    print(f"Total raw detections (threshold 0.01): {len(detections)}")
    if len(detections) > 0:
        print(f"Max Confidence: {np.max(detections.confidence):.4f}")
        # Print top 5 detections
        indices = np.argsort(detections.confidence)[::-1][:5]
        for idx in indices:
            class_id = int(detections.class_id[idx])
            label = model.class_names[class_id] if class_id < len(model.class_names) else f"ID {class_id}"
            print(f"  - {label}: {detections.confidence[idx]:.4f}")
    else:
        print("NO DETECTIONS AT ALL at 0.01 threshold")

if __name__ == "__main__":
    test()

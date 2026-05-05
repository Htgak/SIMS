import cv2
import numpy as np
from rfdetr import RFDETRNano

def debug_labels():
    model = RFDETRNano()
    frame = cv2.imread('test_frame.jpg')
    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    
    # Raw prediction (NO manual shifts yet)
    results = model.predict(rgb, threshold=0.01)
    res = results[0] if isinstance(results, list) else results
    
    print(f"Total: {len(res)}")
    indices = np.argsort(res.confidence)[::-1][:10]
    
    for i in indices:
        conf = res.confidence[i]
        raw_id = int(res.class_id[i])
        raw_label = model.class_names[raw_id] if raw_id < len(model.class_names) else "OOB"
        
        # Calculate shifted
        shifted_id = max(0, raw_id - 1)
        shifted_label = model.class_names[shifted_id] if shifted_id < len(model.class_names) else "OOB"
        
        print(f"RAW ID: {raw_id} -> {raw_label} ({conf:.4f}) | SHIFTED: {shifted_id} -> {shifted_label}")

if __name__ == "__main__":
    debug_labels()

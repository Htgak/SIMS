import os
import time
import cv2
import numpy as np
from .coco_mapping import COCO_91_LABELS
from cv_engine.shoplifting_detector import ShopliftingDetector
from rfdetr import RFDETRBase, RFDETRLarge, RFDETRMedium, RFDETRNano, RFDETRSmall

class CVEngine:
    def __init__(self, api_url="http://localhost:8000/api/v1", enable_shoplifting_detection=True):
        self.api_url = api_url
        self.enable_shoplifting_detection = enable_shoplifting_detection

        variant = os.getenv("RFDETR_VARIANT", "nano").lower()
        model_classes = {
            "nano": RFDETRNano,
            "small": RFDETRSmall,
            "medium": RFDETRMedium,
            "base": RFDETRBase,
            "large": RFDETRLarge,
        }
        model_cls = model_classes.get(variant, RFDETRNano)
        weights_path = self._resolve_pretrained_weights_path(variant)

        print(f"Loading RF-DETR ({variant}) model for object detection...")
        self.model = model_cls(pretrain_weights=weights_path)
        self.model_resolution = int(getattr(self.model.model, "resolution", 384))
        try:
            self.model.optimize_for_inference()
        except Exception:
            pass
        print("RF-DETR model loaded.")

        self.frame_count = 0
        self.inference_imgsz = int(os.getenv("CV_INFERENCE_IMGSZ", str(self.model_resolution)))
        self.conf_threshold = float(os.getenv("CV_CONF_THRESHOLD", "0.25"))
        self.class_names = getattr(self.model, "class_names", [])
        
        if self.enable_shoplifting_detection:
            self.shoplifting_detector = ShopliftingDetector(class_names=self.class_names)

    def detect_only(self, frame):
        """Perform inference and return raw detection data with index correction."""
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        detections = self.model.predict(
            rgb_frame,
            threshold=self.conf_threshold,
            shape=(self.inference_imgsz, self.inference_imgsz),
        )

        if isinstance(detections, list):
            detections = detections[0] if detections else None
            
        if detections is not None and len(detections) > 0:
            # FIX: RF-DETR uses COCO-91 categorical IDs (1=person, 85=clock).
            # We map them to the 0-indexed system class_names list.
            corrected_ids = []
            for raw_id in detections.class_id:
                raw_id = int(raw_id)
                label = COCO_91_LABELS.get(raw_id, "unknown")
                try:
                    # Find where this label lives in our sequential 80 list
                    new_id = self.class_names.index(label)
                except ValueError:
                    # Fallback if label not in 80 list (e.g. background or extra classes)
                    new_id = 0 if label == "person" else 79 # toothbrush/unknown
                corrected_ids.append(new_id)
            
            detections.class_id = np.array(corrected_ids, dtype=int)
            
        return detections

    def detect_and_track_logic(self, frame):
        """Standard detections + shoplifting tracking logic without drawing."""
        self.frame_count += 1
        
        detections = self.detect_only(frame)
        num_dets = len(detections) if detections is not None else 0
        
        # Diagnostic Log
        if self.frame_count % 30 == 0:
            top_label = "None"
            if detections is not None and len(detections) > 0:
                top_idx = int(detections.class_id[0])
                top_label = self.class_names[top_idx] if top_idx < len(self.class_names) else f"ID {top_idx}"
            print(f"[AI HEARTBEAT] Camera Processing... Detections: {num_dets} | Top Object: {top_label}")

        if not self.enable_shoplifting_detection:
            return detections, [], {}
            
        # Run tracking + behavior logic
        tracked_persons, detected_objects, suspicious_info = self.shoplifting_detector.detect_and_track(
            frame, self.frame_count, detections
        )
        return tracked_persons, detected_objects, suspicious_info

    def detect_and_process(self, frame):
        annotated_frame = frame.copy()
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

        detections = self.model.predict(
            rgb_frame,
            threshold=self.conf_threshold,
            shape=(self.inference_imgsz, self.inference_imgsz),
        )

        if isinstance(detections, list):
            detections = detections[0] if detections else None

        if self.enable_shoplifting_detection:
            tracked_persons, detected_objects, suspicious_info = self.shoplifting_detector.detect_and_track(
                frame, self.frame_count, detections
            )
            annotated_frame = self.shoplifting_detector.draw_comprehensive_frame(
                annotated_frame, tracked_persons, detected_objects, suspicious_info
            )
            self.shoplifting_detector.capture_threat_screenshot(frame, suspicious_info)
        else:
            if detections is not None and len(detections) > 0:
                boxes = detections.xyxy
                class_ids = detections.class_id
                confs = detections.confidence

                for box, class_id, conf in zip(boxes, class_ids, confs):
                    x1, y1, x2, y2 = map(int, box)
                    class_idx = int(class_id)
                    label = self.class_names[class_idx] if 0 <= class_idx < len(self.class_names) else str(class_idx)
                    color = (0, 255, 0)

                    cv2.rectangle(annotated_frame, (x1, y1), (x2, y2), color, 2)
                    cv2.putText(
                        annotated_frame,
                        f"{label} {conf:.2f}",
                        (x1, max(20, y1 - 8)),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.55,
                        color,
                        2,
                    )

        self.frame_count += 1
        self._draw_status_overlay(annotated_frame)
        return annotated_frame


    def _draw_status_overlay(self, frame):
        overlay = frame.copy()
        cv2.rectangle(overlay, (0, frame.shape[0] - 42), (frame.shape[1], frame.shape[0]), (0, 0, 0), -1)
        cv2.addWeighted(overlay, 0.35, frame, 0.65, 0, frame)

        status_text = f"Frame {self.frame_count} | Object Detection: ON | Model: RF-DETR"
        cv2.putText(
            frame,
            status_text,
            (10, frame.shape[0] - 14),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.55,
            (230, 230, 230),
            2,
        )

    @staticmethod
    def _resolve_pretrained_weights_path(variant: str) -> str:
        cv_dir = os.path.dirname(__file__)
        model_dir = os.path.abspath(os.path.join(cv_dir, "models"))
        os.makedirs(model_dir, exist_ok=True)
        return os.path.join(model_dir, f"rf-detr-{variant}.pth")

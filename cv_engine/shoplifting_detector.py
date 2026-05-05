import os
import time
from collections import defaultdict, deque
from datetime import datetime

import cv2
import numpy as np
import supervision as sv


class ShopliftingDetector:
    """Theft-focused detector using tracked people plus nearby object detections."""

    def __init__(self, class_names=None):
        """Initializes detector with external class names map instead of internal YOLO model.
        This provides a speed bump, since we reuse RF-DETR detections."""
        self.class_names = class_names or []
        self.model_name_map = {i: name for i, name in enumerate(self.class_names)}
        
        # Determine PERSON_CLASS_ID dynamically from class_names
        self.PERSON_CLASS_ID = 0
        for i, name in enumerate(self.class_names):
            if name.lower() == "person":
                self.PERSON_CLASS_ID = i
                break

        # Retail/carryable object classes from COCO labels.
        self.object_class_ids = {24, 26, 28, 39, 63, 67, 73}  # bag, bottle, laptop, phone, book
        self.high_risk_object_labels = {"backpack", "handbag", "suitcase", "laptop", "cell phone"}

        # Use Supervision ByteTrack for people tracking over time
        self.tracker = sv.ByteTrack()

        self.tracks = {}  # track_id -> deque[(x, y)]
        self.track_start_positions = {}  # track_id -> (x, y)
        self.track_start_times = {}  # track_id -> timestamp
        self.track_last_seen = {}  # track_id -> frame_count
        self.interaction_history = defaultdict(lambda: deque(maxlen=20))  # track_id -> deque[int]

        project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
        self.screenshot_dir = os.path.join(project_root, "threat_screenshots")
        os.makedirs(self.screenshot_dir, exist_ok=True)
        self.last_capture_time = {}  # track_id -> unix_ts

        self.loiter_time_threshold = 5.0
        self.loiter_distance_threshold = 55
        self.rapid_movement_threshold = 95
        self.object_interaction_min_hits = 4
        self.screenshot_cooldown_seconds = 12

    def detect_and_track(self, frame, frame_count, all_detections):
        """
        Process detections for behavior and tracking. Replaces internal YOLO calls to eliminate lag.
        
        Args:
            frame: the raw image frame
            frame_count: the current frame number
            all_detections: supervision.Detections object with all RF-DETR detections
        """
        if all_detections is None:
            all_detections = sv.Detections.empty()
            
        # 1. Separate persons for tracking
        person_mask = all_detections.class_id == self.PERSON_CLASS_ID
        person_detections = all_detections[person_mask]
        
        # Track persons
        tracked_persons = self.tracker.update_with_detections(person_detections)

        # 2. Extract objects
        detected_objects = []
        for bbox, class_id, conf in zip(all_detections.xyxy, all_detections.class_id, all_detections.confidence):
            class_id = int(class_id)
            # Show ALL objects that aren't people (people are tracked separately)
            if class_id != self.PERSON_CLASS_ID:
                label = self.model_name_map.get(class_id, str(class_id))
                detected_objects.append({
                    "bbox": bbox,
                    "class_id": class_id,
                    "label": label,
                    "confidence": float(conf)
                })

        suspicious_info = {}
        now = time.time()

        if len(tracked_persons) > 0 and tracked_persons.tracker_id is not None:
            boxes = tracked_persons.xyxy
            track_ids = tracked_persons.tracker_id

            for box, track_id in zip(boxes, track_ids):
                x1, y1, x2, y2 = box
                center_x = int((x1 + x2) / 2)
                center_y = int((y1 + y2) / 2)

                if track_id not in self.tracks:
                    self.tracks[track_id] = deque(maxlen=40)
                    self.track_start_positions[track_id] = (center_x, center_y)
                    self.track_start_times[track_id] = now

                self.tracks[track_id].append((center_x, center_y))
                self.track_last_seen[track_id] = frame_count

                behaviors, nearby_labels = self._analyze_behavior(
                    track_id=track_id,
                    person_box=box,
                    center=(center_x, center_y),
                    current_time=now,
                    detected_objects=detected_objects,
                )

                if behaviors:
                    suspicious_info[track_id] = {
                        "bbox": box,
                        "behaviors": behaviors,
                        "threat_level": self._assess_threat_level(behaviors),
                        "position": (center_x, center_y),
                        "nearby_objects": nearby_labels,
                    }

        if frame_count % 60 == 0:
            self._cleanup_stale_tracks(frame_count)

        return tracked_persons, detected_objects, suspicious_info

    def _analyze_behavior(self, track_id, person_box, center, current_time, detected_objects):
        behaviors = []
        nearby_labels = self._nearby_object_labels(person_box, detected_objects)

        start_pos = self.track_start_positions.get(track_id, center)
        start_time = self.track_start_times.get(track_id, current_time)

        time_elapsed = current_time - start_time
        distance_from_start = np.hypot(center[0] - start_pos[0], center[1] - start_pos[1])
        if time_elapsed >= self.loiter_time_threshold and distance_from_start <= self.loiter_distance_threshold:
            behaviors.append("Loitering")

        if len(self.tracks.get(track_id, [])) >= 2:
            prev_x, prev_y = self.tracks[track_id][-2]
            movement = np.hypot(center[0] - prev_x, center[1] - prev_y)
            if movement >= self.rapid_movement_threshold:
                behaviors.append("Rapid Movement")

        interaction_frames, interacting_labels = self._object_interaction_score(track_id, person_box, detected_objects)
        if interaction_frames >= self.object_interaction_min_hits:
            behaviors.append("Object Interaction")

        if interacting_labels and any(label in self.high_risk_object_labels for label in interacting_labels):
            if interaction_frames >= self.object_interaction_min_hits:
                behaviors.append("Concealment Risk")

        if "Rapid Movement" in behaviors and "Object Interaction" in behaviors:
            behaviors.append("Fleeing With Object")

        return list(dict.fromkeys(behaviors)), nearby_labels

    def _object_interaction_score(self, track_id, person_box, detected_objects):
        interacting_labels = set()

        px1, py1, px2, py2 = person_box
        person_w = max(1.0, px2 - px1)
        person_h = max(1.0, py2 - py1)
        person_diag = np.hypot(person_w, person_h)

        person_center = ((px1 + px2) / 2.0, (py1 + py2) / 2.0)
        distance_threshold = max(60.0, person_diag * 0.35)

        for obj in detected_objects:
            obj_box = obj["bbox"]
            iou = self._box_iou(person_box, obj_box)
            ox1, oy1, ox2, oy2 = obj_box
            object_center = ((ox1 + ox2) / 2.0, (oy1 + oy2) / 2.0)
            distance = self._center_distance(person_center, object_center)
            if iou >= 0.015 or distance <= distance_threshold:
                interacting_labels.add(obj["label"])

        self.interaction_history[track_id].append(1 if interacting_labels else 0)
        score = sum(self.interaction_history[track_id])
        return score, interacting_labels

    def _nearby_object_labels(self, person_box, detected_objects):
        labels = []
        for obj in detected_objects:
            iou = self._box_iou(person_box, obj["bbox"])
            if iou >= 0.01:
                labels.append(obj["label"])
        return sorted(set(labels))

    def _assess_threat_level(self, behaviors):
        if not behaviors:
            return "low"

        high_threat = {"Fleeing With Object", "Concealment Risk"}
        medium_threat = {"Object Interaction", "Rapid Movement", "Loitering"}

        if any(item in high_threat for item in behaviors):
            return "high"
        if len(behaviors) >= 2 and any(item in medium_threat for item in behaviors):
            return "medium"
        if "Object Interaction" in behaviors:
            return "medium"
        return "low"

    def capture_threat_screenshot(self, frame, suspicious_info):
        now = time.time()
        eligible_tracks = [
            track_id
            for track_id, info in suspicious_info.items()
            if info["threat_level"] == "high"
            and (now - self.last_capture_time.get(track_id, 0)) >= self.screenshot_cooldown_seconds
        ]
        if not eligible_tracks:
            return None

        timestamp = datetime.now()
        filename = f"threat_{timestamp.strftime('%Y%m%d_%H%M%S')}.jpg"
        filepath = os.path.join(self.screenshot_dir, filename)

        annotated_frame = frame.copy()
        timestamp_text = timestamp.strftime("%Y-%m-%d %H:%M:%S")
        cv2.rectangle(annotated_frame, (10, 10), (520, 68), (0, 0, 0), -1)
        cv2.putText(
            annotated_frame,
            f"Theft Alert Capture: {timestamp_text}",
            (20, 45),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.8,
            (0, 0, 255),
            2,
        )

        y_offset = 88
        for track_id in eligible_tracks:
            info = suspicious_info[track_id]
            line = f"Track {track_id} | {info['threat_level'].upper()} | {', '.join(info['behaviors'])}"
            cv2.putText(
                annotated_frame,
                line[:120],
                (20, y_offset),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.55,
                (0, 0, 255),
                2,
            )
            y_offset += 24

        cv2.imwrite(filepath, annotated_frame)
        for track_id in eligible_tracks:
            self.last_capture_time[track_id] = now

        print(f"[THREAT] Screenshot captured: {filepath}")
        return filename

    def draw_comprehensive_frame(self, frame, tracked_persons, detected_objects, suspicious_info):
        annotated = frame.copy()

        for obj in detected_objects:
            x1, y1, x2, y2 = map(int, obj["bbox"])
            label = f"{obj['label']} {obj['confidence']:.2f}"
            color = (180, 255, 0) if obj["label"] in self.high_risk_object_labels else (180, 180, 180)
            cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 2)
            cv2.putText(
                annotated,
                label,
                (x1, max(20, y1 - 6)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.45,
                color,
                1,
            )

        if len(tracked_persons) == 0 or tracked_persons.tracker_id is None:
            return annotated

        boxes = tracked_persons.xyxy
        track_ids = tracked_persons.tracker_id

        for box, track_id in zip(boxes, track_ids):
            x1, y1, x2, y2 = map(int, box)
            info = suspicious_info.get(track_id)

            if info:
                threat = info["threat_level"]
                color = (0, 0, 255) if threat == "high" else (0, 165, 255) if threat == "medium" else (0, 255, 255)
                cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 3)
                cv2.putText(
                    annotated,
                    f"ID:{track_id} {threat.upper()}",
                    (x1, max(20, y1 - 30)),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.6,
                    color,
                    2,
                )
                cv2.putText(
                    annotated,
                    ", ".join(info["behaviors"])[:80],
                    (x1, max(20, y1 - 10)),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.5,
                    color,
                    1,
                )
            else:
                cv2.rectangle(annotated, (x1, y1), (x2, y2), (0, 255, 0), 2)
                cv2.putText(
                    annotated,
                    f"ID:{track_id}",
                    (x1, max(20, y1 - 10)),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.5,
                    (0, 255, 0),
                    1,
                )

            if track_id in self.tracks and len(self.tracks[track_id]) > 1:
                points = np.array(self.tracks[track_id], dtype=np.int32)
                cv2.polylines(annotated, [points], False, (255, 255, 0), 2)

        return annotated

    def get_alert_summary(self, suspicious_info):
        if not suspicious_info:
            return None
        high_count = sum(1 for info in suspicious_info.values() if info["threat_level"] == "high")
        medium_count = sum(1 for info in suspicious_info.values() if info["threat_level"] == "medium")
        return {
            "total_suspicious": len(suspicious_info),
            "high_threat_count": high_count,
            "medium_threat_count": medium_count,
        }

    def reset_tracking(self):
        self.tracks.clear()
        self.track_start_positions.clear()
        self.track_start_times.clear()
        self.track_last_seen.clear()
        self.interaction_history.clear()

    def _cleanup_stale_tracks(self, frame_count, max_age=120):
        stale_track_ids = [track_id for track_id, last_seen in self.track_last_seen.items() if frame_count - last_seen > max_age]
        for track_id in stale_track_ids:
            self.tracks.pop(track_id, None)
            self.track_start_positions.pop(track_id, None)
            self.track_start_times.pop(track_id, None)
            self.track_last_seen.pop(track_id, None)
            self.interaction_history.pop(track_id, None)

    @staticmethod
    def _box_iou(box_a, box_b):
        ax1, ay1, ax2, ay2 = box_a
        bx1, by1, bx2, by2 = box_b

        inter_x1 = max(ax1, bx1)
        inter_y1 = max(ay1, by1)
        inter_x2 = min(ax2, bx2)
        inter_y2 = min(ay2, by2)

        if inter_x2 <= inter_x1 or inter_y2 <= inter_y1:
            return 0.0

        inter_area = (inter_x2 - inter_x1) * (inter_y2 - inter_y1)
        area_a = max(0.0, (ax2 - ax1)) * max(0.0, (ay2 - ay1))
        area_b = max(0.0, (bx2 - bx1)) * max(0.0, (by2 - by1))
        union = area_a + area_b - inter_area
        if union <= 0:
            return 0.0
        return float(inter_area / union)

    @staticmethod
    def _center_distance(center_a, center_b):
        return float(np.hypot(center_a[0] - center_b[0], center_a[1] - center_b[1]))

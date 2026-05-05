import os
import sys
import queue
import threading
import time
import traceback
import concurrent.futures
from typing import Dict, Iterator, List, Optional

import cv2
from fastapi import APIRouter, Query
from fastapi.responses import StreamingResponse

router = APIRouter()

MAX_CAMERA_INDEX = int(os.getenv("MAX_CAMERA_INDEX", "8"))
STREAM_WIDTH = int(os.getenv("STREAM_WIDTH", "640"))
STREAM_HEIGHT = int(os.getenv("STREAM_HEIGHT", "360"))
STREAM_FPS = int(os.getenv("STREAM_FPS", "20"))
STREAM_JPEG_QUALITY = int(os.getenv("STREAM_JPEG_QUALITY", "70"))
CV_PROCESS_EVERY_N_FRAMES = max(1, int(os.getenv("CV_PROCESS_EVERY_N_FRAMES", "5")))
CAMERA_DISCOVERY_TTL_SECONDS = float(os.getenv("CAMERA_DISCOVERY_TTL_SECONDS", "60"))
CAMERA_PROBE_CONSECUTIVE_MISS_STOP = int(os.getenv("CAMERA_PROBE_CONSECUTIVE_MISS_STOP", "1"))
PRELOAD_CV_ENGINE = os.getenv("PRELOAD_CV_ENGINE", "1") == "1"

_camera_cache: List[Dict[str, object]] = []
_camera_cache_ts: float = 0.0

_shared_cv_engine = None
_cv_engine_loading = False
_cv_engine_lock = threading.Lock()
_active_stream_counts: Dict[int, int] = {}
_active_stream_lock = threading.Lock()
_camera_locks: Dict[int, threading.Lock] = {}
_camera_locks_guard = threading.Lock()
_camera_ai_waiters: Dict[int, int] = {}
_camera_high_priority_waiters: Dict[int, int] = {}


def _get_camera_lock(camera_index: int) -> threading.Lock:
    with _camera_locks_guard:
        if camera_index not in _camera_locks:
            _camera_locks[camera_index] = threading.Lock()
        return _camera_locks[camera_index]


def _open_capture(camera_index: int):
    if os.name == "nt":
        # MSMF is often better for modern webcams, DSHOW is legacy
        cap = cv2.VideoCapture(camera_index, cv2.CAP_MSMF)
        if not cap.isOpened():
            cap.release()
            cap = cv2.VideoCapture(camera_index, cv2.CAP_DSHOW)
        if not cap.isOpened():
            cap.release()
            cap = cv2.VideoCapture(camera_index)
    else:
        cap = cv2.VideoCapture(camera_index)

    return cap


def _safe_set_capture_property(cap, prop, value):
    try:
        cap.set(prop, value)
    except cv2.error:
        pass


def _create_capture(camera_index: int):
    cap = None
    try:
        cap = _open_capture(camera_index)
    except cv2.error as exc:
        print(f"OpenCV capture open error for camera {camera_index}: {exc}")
        return None

    if not cap.isOpened():
        return None

    _safe_set_capture_property(cap, cv2.CAP_PROP_FRAME_WIDTH, STREAM_WIDTH)
    _safe_set_capture_property(cap, cv2.CAP_PROP_FRAME_HEIGHT, STREAM_HEIGHT)
    _safe_set_capture_property(cap, cv2.CAP_PROP_FPS, STREAM_FPS)
    _safe_set_capture_property(cap, cv2.CAP_PROP_BUFFERSIZE, 1)
    return cap


def _load_cv_engine():
    cv_engine = None
    use_cv = False

    try:
        project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
        if project_root not in sys.path:
            sys.path.insert(0, project_root)

        from cv_engine.detector import CVEngine

        cv_engine = CVEngine()
        use_cv = True
        print("CV Engine loaded successfully for streaming")
    except Exception as exc:
        print(f"CV Engine not available (using basic stream): {exc}")
        traceback.print_exc()

    return cv_engine, use_cv


def _load_cv_engine_worker():
    global _shared_cv_engine
    global _cv_engine_loading
    cv_engine, use_cv = _load_cv_engine()
    if use_cv and cv_engine is not None:
        _shared_cv_engine = cv_engine
    with _cv_engine_lock:
        _cv_engine_loading = False


def _ensure_cv_engine_async():
    global _cv_engine_loading
    if _shared_cv_engine is not None:
        return

    with _cv_engine_lock:
        if _cv_engine_loading or _shared_cv_engine is not None:
            return
        _cv_engine_loading = True

    thread = threading.Thread(target=_load_cv_engine_worker, daemon=True)
    thread.start()


def _mark_stream_started(camera_index: int):
    with _active_stream_lock:
        _active_stream_counts[camera_index] = _active_stream_counts.get(camera_index, 0) + 1


def _mark_stream_stopped(camera_index: int):
    with _active_stream_lock:
        count = _active_stream_counts.get(camera_index, 0) - 1
        if count <= 0:
            _active_stream_counts.pop(camera_index, None)
        else:
            _active_stream_counts[camera_index] = count


def _active_camera_indices():
    with _active_stream_lock:
        return set(_active_stream_counts.keys())


def _register_ai_waiter(camera_index: int):
    with _active_stream_lock:
        _camera_ai_waiters[camera_index] = _camera_ai_waiters.get(camera_index, 0) + 1


def _unregister_ai_waiter(camera_index: int):
    with _active_stream_lock:
        count = _camera_ai_waiters.get(camera_index, 0) - 1
        if count <= 0:
            _camera_ai_waiters.pop(camera_index, None)
        else:
            _camera_ai_waiters[camera_index] = count


def _has_ai_waiter(camera_index: int) -> bool:
    with _active_stream_lock:
        return _camera_ai_waiters.get(camera_index, 0) > 0


def _register_high_priority_waiter(camera_index: int):
    with _active_stream_lock:
        _camera_high_priority_waiters[camera_index] = _camera_high_priority_waiters.get(camera_index, 0) + 1


def _unregister_high_priority_waiter(camera_index: int):
    with _active_stream_lock:
        count = _camera_high_priority_waiters.get(camera_index, 0) - 1
        if count <= 0:
            _camera_high_priority_waiters.pop(camera_index, None)
        else:
            _camera_high_priority_waiters[camera_index] = count


def _has_high_priority_waiter(camera_index: int) -> bool:
    with _active_stream_lock:
        return _camera_high_priority_waiters.get(camera_index, 0) > 0


def _probe_camera(camera_index: int) -> bool:
    cap = _open_capture(camera_index)
    if cap is None or not cap.isOpened():
        return False

    ok = False
    # Some cameras need more time to warm up on Windows
    for _ in range(15):
        frame_ok, _ = cap.read()
        if frame_ok:
            ok = True
            break
        time.sleep(0.2)

    cap.release()
    return ok


def discover_cameras(max_index: int = MAX_CAMERA_INDEX, force_refresh: bool = False) -> List[Dict[str, object]]:
    global _camera_cache
    global _camera_cache_ts

    now = time.time()
    if not force_refresh and _camera_cache and (now - _camera_cache_ts) < CAMERA_DISCOVERY_TTL_SECONDS:
        return list(_camera_cache)

    cameras: List[Dict[str, object]] = []
    consecutive_misses = 0
    active_indices = _active_camera_indices()
    for camera_index in range(max_index):
        print(f"DEBUG: Probing camera index {camera_index}...")
        if camera_index in active_indices:
            cameras.append(
                {
                    "id": f"cam-{camera_index}",
                    "name": f"Camera {camera_index + 1}",
                    "camera_index": camera_index,
                    "status": "online",
                }
            )
            consecutive_misses = 0
            continue

        if not _probe_camera(camera_index):
            consecutive_misses += 1
            if cameras and consecutive_misses >= CAMERA_PROBE_CONSECUTIVE_MISS_STOP:
                break
            continue

        consecutive_misses = 0

        cameras.append(
            {
                "id": f"cam-{camera_index}",
                "name": f"Camera {camera_index + 1}",
                "camera_index": camera_index,
                "status": "online",
            }
        )

    _camera_cache = cameras
    _camera_cache_ts = now
    return list(cameras)


class CameraBroadcaster:
    def __init__(self, camera_index: int):
        self.camera_index = camera_index
        self.cap = None
        self.last_frame = None
        self.last_annotated_frame = None
        self.last_ai_data = None
        self.is_running = False
        self.subscribers = 0
        self.lock = threading.Lock()
        self.thread = None
        self.cv_engine = None
        self.executor = concurrent.futures.ThreadPoolExecutor(max_workers=1)
        self.ai_future = None

    def start(self):
        with self.lock:
            if not self.is_running:
                self.is_running = True
                self.thread = threading.Thread(target=self._run, daemon=True)
                self.thread.start()
                print(f"Broadcaster started for camera {self.camera_index}")

    def stop(self):
        with self.lock:
            self.is_running = False
            if self.thread:
                self.thread.join(timeout=1.0)
            if self.cap:
                self.cap.release()
                self.cap = None
            self.executor.shutdown(wait=False)
            print(f"Broadcaster stopped for camera {self.camera_index}")

    def _run(self):
        self.cap = _create_capture(self.camera_index)
        if not self.cap or not self.cap.isOpened():
            print(f"FAILED to open camera {self.camera_index}")
            self.is_running = False
            return

        print(f"Capture loop active for camera {self.camera_index}")
        
        consecutive_failures = 0
        while self.is_running:
            success, frame = self.cap.read()
            
            if not success:
                consecutive_failures += 1
                if consecutive_failures > 30:
                    print(f"Camera {self.camera_index} stalled. Attempting recovery...")
                    if self.cap: self.cap.release()
                    self.cap = _create_capture(self.camera_index)
                    consecutive_failures = 0
                time.sleep(0.1)
                continue
            
            consecutive_failures = 0
            
            # Update engine reference
            if self.cv_engine is None:
                self.cv_engine = _shared_cv_engine

            with self.lock:
                self.last_frame = frame.copy()
            
            # Non-blocking AI dispatch with rate limiting (max ~8 FPS AI)
            if self.cv_engine is not None:
                if self.ai_future is None:
                    self.ai_future = self.executor.submit(self.cv_engine.detect_and_track_logic, frame.copy())
                elif self.ai_future.done():
                    try:
                        self.last_ai_data = self.ai_future.result()
                    except Exception as e:
                        print(f"Broadcaster AI error (cam {self.camera_index}): {e}")
                    
                    # Throttle AI dispatch slightly to save CPU for camera IO
                    time.sleep(0.02)
                    self.ai_future = self.executor.submit(self.cv_engine.detect_and_track_logic, frame.copy())

            # Speed up frame pulling to keep camera buffer clean (USB cameras like this)
            time.sleep(0.001)

    def get_frame(self, enable_ai: bool = False):
        with self.lock:
            if self.last_frame is None:
                return None
            
            output = self.last_frame.copy()
            
            if enable_ai and self.cv_engine:
                num_dets = 0
                if self.last_ai_data:
                    tracked_persons, detected_objects, suspicious_info = self.last_ai_data
                    num_dets = len(tracked_persons) + len(detected_objects)
                    output = self.cv_engine.shoplifting_detector.draw_comprehensive_frame(
                        output, tracked_persons, detected_objects, suspicious_info
                    )
                
                # Diagnostic Overlay
                status_text = f"AI: ACTIVE | DETS: {num_dets}"
                cv2.putText(output, status_text, (12, 28),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
            elif enable_ai and _cv_engine_loading:
                cv2.putText(output, "AI LOADING...", (12, 28),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 215, 255), 2)
            
            return output

class CameraManager:
    def __init__(self):
        self.broadcasters: Dict[int, CameraBroadcaster] = {}
        self.lock = threading.Lock()

    def get_broadcaster(self, camera_index: int) -> CameraBroadcaster:
        with self.lock:
            if camera_index not in self.broadcasters:
                self.broadcasters[camera_index] = CameraBroadcaster(camera_index)
                self.broadcasters[camera_index].start()
            
            self.broadcasters[camera_index].subscribers += 1
            return self.broadcasters[camera_index]

    def release_broadcaster(self, camera_index: int):
        with self.lock:
            if camera_index in self.broadcasters:
                self.broadcasters[camera_index].subscribers -= 1
                if self.broadcasters[camera_index].subscribers <= 0:
                    self.broadcasters[camera_index].stop()
                    del self.broadcasters[camera_index]

_camera_manager = CameraManager()

def generate_frames(camera_index: int = 0, enable_ai: bool = False, priority: str = "low") -> Iterator[bytes]:
    broadcaster = _camera_manager.get_broadcaster(camera_index)
    ai_waiter_registered = False
    
    if enable_ai:
        _ensure_cv_engine_async()
        _register_ai_waiter(camera_index)
        ai_waiter_registered = True

    try:
        last_yield_time = 0
        fps_throttle = 1.0 / STREAM_FPS

        while True:
            # Check for high-priority yielding if we are low priority
            if priority != "high" and _has_high_priority_waiter(camera_index):
                break

            current_time = time.time()
            if current_time - last_yield_time < fps_throttle:
                time.sleep(0.005)
                continue

            frame = broadcaster.get_frame(enable_ai=enable_ai)
            if frame is None:
                time.sleep(0.05)
                continue

            ok, buffer = cv2.imencode(".jpg", frame, [int(cv2.IMWRITE_JPEG_QUALITY), STREAM_JPEG_QUALITY])
            if not ok: continue

            last_yield_time = current_time
            yield (b"--frame\r\n" b"Content-Type: image/jpeg\r\n\r\n" + buffer.tobytes() + b"\r\n")

    except Exception as e:
        print(f"Stream exception for camera {camera_index}: {e}")
    finally:
        _camera_manager.release_broadcaster(camera_index)
        if ai_waiter_registered:
            _unregister_ai_waiter(camera_index)





@router.get("/live-feed")
async def video_feed():
    return StreamingResponse(
        generate_frames(0, enable_ai=True),
        media_type="multipart/x-mixed-replace; boundary=frame",
    )


@router.get("/live-feed/{camera_index}")
async def video_feed_by_camera(camera_index: int, ai: bool = Query(default=True), priority: str = "low"):
    return StreamingResponse(
        generate_frames(camera_index, enable_ai=ai, priority=priority),
        media_type="multipart/x-mixed-replace; boundary=frame",
    )


@router.get("/camera-status")
async def camera_status():
    cameras = discover_cameras()
    if cameras:
        _ensure_cv_engine_async()
    return {
        "available": len(cameras) > 0,
        "message": "Camera ready" if cameras else "Camera not found",
        "object_detection": True,
        "cv_model": "RF-DETR",
        "theft_control": False,
        "cameras": cameras,
    }


if PRELOAD_CV_ENGINE:
    _ensure_cv_engine_async()

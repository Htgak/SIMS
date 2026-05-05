import cv2
import sys
import os
import argparse

# Add project root to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from cv_engine.detector import CVEngine

def main():
    # Parse command-line arguments
    parser = argparse.ArgumentParser(description='SIOML Computer Vision System with Shoplifting Detection')
    parser.add_argument('--no-shoplifting', action='store_true',
                        help='Disable shoplifting detection (basic mode)')
    parser.add_argument('--camera', type=int, default=0,
                        help='Camera index (default: 0)')
    args = parser.parse_args()
    
    print("=" * 70)
    print("  SMART INVENTORY AI - COMPUTER VISION SYSTEM")
    print("=" * 70)
    
    enable_shoplifting = not args.no_shoplifting
    
    if enable_shoplifting:
        print("  Mode: ADVANCED - Shoplifting Detection ENABLED")
        print("  Features: QR Tracking + Behavioral Analysis + Theft Alerts")
    else:
        print("  Mode: BASIC - QR Tracking Only")
        print("  Features: QR Tracking + Person Detection")
    
    print("=" * 70)
    print()
    
    # Initialize Engine
    engine = CVEngine(enable_shoplifting_detection=enable_shoplifting)
    
    print()
    print("=" * 70)
    print("  SYSTEM READY")
    print("=" * 70)
    print("  Controls:")
    print("    Q - Quit")
    print("    R - Reset tracking data (if shoplifting detection enabled)")
    print("=" * 70)
    print()
    
    # Open Camera
    cap = cv2.VideoCapture(args.camera)
    
    if not cap.isOpened():
        print(f"❌ Error: Could not open camera {args.camera}.")
        return

    print(f"✓ Camera {args.camera} active. Press 'q' to exit, 'r' to reset tracking.")
    print()

    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                print("Failed to grab frame")
                break

            # Process Frame
            try:
                annotated_frame = engine.detect_and_process(frame)
            except Exception as e:
                print(f"Processing Error: {e}")
                import traceback
                traceback.print_exc()
                annotated_frame = frame

            # Show Output
            window_name = 'SIOML - Smart Inventory + Theft Detection' if enable_shoplifting else 'SIOML - Inventory CV'
            cv2.imshow(window_name, annotated_frame)

            # Handle keyboard input
            key = cv2.waitKey(1) & 0xFF
            if key == ord('q'):
                print("\nShutting down...")
                break
            elif key == ord('r') and enable_shoplifting:
                print("\n🔄 Resetting tracking data...")
                engine.shoplifting_detector.reset_tracking()
                engine.frame_count = 0
                print("✓ Tracking data reset")
    except KeyboardInterrupt:
        print("\n\nInterrupted by user")
    finally:
        cap.release()
        cv2.destroyAllWindows()
        print("\n✓ Camera released. System shutdown complete.")

if __name__ == "__main__":
    main()


import { useState, useEffect, useRef } from 'react';
import { getBearing, interpolatePoints } from '../utils/geoUtils';

interface Position {
    lat: number;
    lng: number;
}

/**
 * Custom hook for smooth 60FPS truck animation.
 * It interpolates between the current position and the target position
 * received from Socket.IO updates.
 */
export function useTrackingAnimation(targetPos: Position | null, animationDuration: number = 2000) {
    const [interpolatedPos, setInterpolatedPos] = useState<Position | null>(targetPos);
    const [rotation, setRotation] = useState(0);
    const currentPosRef = useRef<Position | null>(targetPos);
    const animationFrameRef = useRef<number | null>(null);
    const startTimeRef = useRef<number | null>(null);
    const previousTargetRef = useRef<Position | null>(targetPos);

    useEffect(() => {
        if (!targetPos) return;

        // If target changed, start interpolation from current location to new target
        if (
            !previousTargetRef.current || 
            targetPos.lat !== previousTargetRef.current.lat || 
            targetPos.lng !== previousTargetRef.current.lng
        ) {
            
            // Calculate bearing for rotation
            if (currentPosRef.current) {
                const bearing = getBearing(currentPosRef.current, targetPos);
                setRotation(bearing);
            }

            const animate = (timestamp: number) => {
                if (!startTimeRef.current) startTimeRef.current = timestamp;
                const elapsed = timestamp - startTimeRef.current;
                const progress = Math.min(elapsed / animationDuration, 1);

                // Simple Easing (Optional, but user requested)
                const easedProgress = 1 - Math.pow(1 - progress, 3); // ease-out-cubic

                if (currentPosRef.current && targetPos) {
                    const nextPos = interpolatePoints(currentPosRef.current, targetPos, easedProgress);
                    setInterpolatedPos(nextPos);
                    
                    if (progress < 1) {
                        animationFrameRef.current = requestAnimationFrame(animate);
                    } else {
                        // Finished interpolation to this target
                        currentPosRef.current = targetPos;
                        previousTargetRef.current = targetPos;
                        startTimeRef.current = null;
                    }
                }
            };

            // Cancel any previous frames and reset
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
            startTimeRef.current = null;
            animationFrameRef.current = requestAnimationFrame(animate);
        }

        return () => {
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        };
    }, [targetPos, animationDuration]);

    return { interpolatedPos, rotation };
}

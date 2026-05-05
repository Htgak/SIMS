import * as geolib from 'geolib';

/**
 * Calculates the bearing between two coordinates in degrees.
 */
export function getBearing(p1: {lat: number, lng: number}, p2: {lat: number, lng: number}): number {
    const lat1 = p1.lat * (Math.PI / 180);
    const lng1 = p1.lng * (Math.PI / 180);
    const lat2 = p2.lat * (Math.PI / 180);
    const lng2 = p2.lng * (Math.PI / 180);

    const dLon = lng2 - lng1;
    const y = Math.sin(dLon) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
    const brng = Math.atan2(y, x);
    return ((brng * 180) / Math.PI + 360) % 360;
}

/**
 * Linear interpolation between two coordinates based on a fraction (0-1).
 */
export function interpolatePoints(p1: {lat: number, lng: number}, p2: {lat: number, lng: number}, fraction: number) {
    return {
        lat: p1.lat + (p2.lat - p1.lat) * fraction,
        lng: p1.lng + (p2.lng - p1.lng) * fraction
    };
}

/**
 * Calculates remaining distance and ETA based on current speed.
 */
export function calculateETA(currentPos: {lat: number, lng: number}, destination: {lat: number, lng: number}, speedKmh: number) {
    const distanceMeters = geolib.getDistance(
        { latitude: currentPos.lat, longitude: currentPos.lng },
        { latitude: destination.lat, longitude: destination.lng }
    );
    const distanceKm = distanceMeters / 1000;
    
    // Average time in minutes (speed is km/h)
    // 60 minutes in an hour, so (distance / speed) * 60
    const timeMinutes = speedKmh > 0 ? (distanceKm / speedKmh) * 60 : 0;
    
    return {
        distanceKm: distanceKm.toFixed(1),
        etaMinutes: Math.ceil(timeMinutes)
    };
}

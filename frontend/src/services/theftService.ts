/**
 * Theft Detection API Service
 * Handles all API calls for theft alerts and video playback
 */

const API_BASE_URL = 'http://localhost:8000/api/v1';

export interface TheftAlert {
    id: number;
    timestamp: string;
    track_id: number;
    threat_level: 'low' | 'medium' | 'high';
    behavior_type: string;
    frame_count: number | null;
    location_id: number | null;
    status: 'pending' | 'reviewed' | 'false_alarm' | 'confirmed';
    notes: string | null;
    description: string | null;
    video_path: string | null;
    screenshot_path?: string | null;
}

export const theftService = {
    /**
     * Fetch all theft alerts with optional filtering
     */
    async getAlerts(filters?: {
        status?: string;
        threat_level?: string;
        skip?: number;
        limit?: number;
    }): Promise<TheftAlert[]> {
        const params = new URLSearchParams();
        if (filters?.status) params.append('status', filters.status);
        if (filters?.threat_level) params.append('threat_level', filters.threat_level);
        if (filters?.skip) params.append('skip', filters.skip.toString());
        if (filters?.limit) params.append('limit', filters.limit.toString());

        const response = await fetch(`${API_BASE_URL}/theft-alerts/?${params}`);
        if (!response.ok) throw new Error('Failed to fetch alerts');
        return response.json();
    },

    /**
     * Get a single alert by ID
     */
    async getAlert(id: number): Promise<TheftAlert> {
        const response = await fetch(`${API_BASE_URL}/theft-alerts/${id}`);
        if (!response.ok) throw new Error('Failed to fetch alert');
        return response.json();
    },

    /**
     * Update alert status
     */
    async updateAlert(id: number, data: { status?: string; notes?: string }): Promise<TheftAlert> {
        const response = await fetch(`${API_BASE_URL}/theft-alerts/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error('Failed to update alert');
        return response.json();
    },

    /**
     * Resolve evidence URL from a stored media path.
     * Supports both recordings and screenshot captures.
     */
    getEvidenceUrl(mediaPath: string | null | undefined): string | null {
        if (!mediaPath) return null;
        if (mediaPath.startsWith('http://') || mediaPath.startsWith('https://')) return mediaPath;
        if (mediaPath.startsWith('recordings/')) return `http://localhost:8000/${mediaPath}`;
        if (mediaPath.startsWith('threat_screenshots/')) return `http://localhost:8000/${mediaPath}`;
        if (this.isImageEvidence(mediaPath)) return `http://localhost:8000/threat_screenshots/${mediaPath}`;
        return `http://localhost:8000/recordings/${mediaPath}`;
    },

    isImageEvidence(mediaPath: string | null | undefined): boolean {
        if (!mediaPath) return false;
        const value = mediaPath.toLowerCase();
        return value.endsWith('.jpg') || value.endsWith('.jpeg') || value.endsWith('.png') || value.endsWith('.webp');
    }
};

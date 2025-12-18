// Spotify API Configuration
export const SPOTIFY_CONFIG = {
    clientId: process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID!,
    redirectUri: process.env.NEXT_PUBLIC_SPOTIFY_REDIRECT_URI!,
    scopes: [
        'user-read-email',
        'user-read-private',
        'user-read-playback-state',
        'user-modify-playback-state',
        'user-read-currently-playing',
        'streaming',
        'user-library-read',
        'user-library-modify',
        'user-read-recently-played',
        'user-top-read',
        'playlist-read-private',
        'playlist-modify-public',
        'playlist-modify-private',
    ],
};

// Generate Spotify authorization URL
export function getSpotifyAuthUrl(): string {
    const params = new URLSearchParams({
        client_id: SPOTIFY_CONFIG.clientId,
        response_type: 'code',
        redirect_uri: SPOTIFY_CONFIG.redirectUri,
        scope: SPOTIFY_CONFIG.scopes.join(' '),
        show_dialog: 'true',
    });

    return `https://accounts.spotify.com/authorize?${params.toString()}`;
}

// Spotify API base URL
const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';

// Spotify API client
export class SpotifyApi {
    private accessToken: string;

    constructor(accessToken: string) {
        this.accessToken = accessToken;
    }

    private async fetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
        const response = await fetch(`${SPOTIFY_API_BASE}${endpoint}`, {
            ...options,
            headers: {
                'Authorization': `Bearer ${this.accessToken}`,
                'Content-Type': 'application/json',
                ...options.headers,
            },
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`Spotify API error (${response.status}): ${endpoint}`, errorText);
            throw new Error(`Spotify API error: ${response.status}`);
        }

        return response.json();
    }

    // Search for Tamil songs
    async searchTamilSongs(query: string, limit = 20) {
        const searchQuery = encodeURIComponent(`${query} tamil`);
        return this.fetch<SpotifySearchResponse>(
            `/search?q=${searchQuery}&type=track&market=IN&limit=${limit}`
        );
    }

    // Get Tamil playlists
    async getTamilPlaylists(limit = 20) {
        return this.fetch<SpotifySearchResponse>(
            `/search?q=tamil&type=playlist&market=IN&limit=${limit}`
        );
    }

    // Get track details
    async getTrack(trackId: string) {
        return this.fetch<SpotifyTrack>(`/tracks/${trackId}`);
    }

    // Get multiple tracks
    async getTracks(trackIds: string[]) {
        const ids = trackIds.join(',');
        return this.fetch<{ tracks: SpotifyTrack[] }>(`/tracks?ids=${ids}`);
    }

    // Get user's recently played
    async getRecentlyPlayed(limit = 20) {
        return this.fetch<SpotifyRecentlyPlayedResponse>(
            `/me/player/recently-played?limit=${limit}`
        );
    }

    // Get user's top tracks
    async getTopTracks(timeRange: 'short_term' | 'medium_term' | 'long_term' = 'medium_term', limit = 20) {
        return this.fetch<SpotifyTopTracksResponse>(
            `/me/top/tracks?time_range=${timeRange}&limit=${limit}`
        );
    }

    // Get recommendations
    async getRecommendations(seedTracks: string[], seedArtists: string[] = [], seedGenres: string[] = []) {
        const params = new URLSearchParams();
        if (seedTracks.length) params.append('seed_tracks', seedTracks.slice(0, 5).join(','));
        if (seedArtists.length) params.append('seed_artists', seedArtists.slice(0, 5).join(','));
        if (seedGenres.length) params.append('seed_genres', seedGenres.slice(0, 5).join(','));
        params.append('market', 'IN');
        params.append('limit', '20');

        return this.fetch<SpotifyRecommendationsResponse>(
            `/recommendations?${params.toString()}`
        );
    }

    // Get new releases
    async getNewReleases(limit = 20) {
        return this.fetch<SpotifyNewReleasesResponse>(
            `/browse/new-releases?country=IN&limit=${limit}`
        );
    }

    // Start/resume playback
    async play(deviceId: string, uris?: string[], contextUri?: string, positionMs?: number) {
        const body: Record<string, unknown> = {};
        if (uris) body.uris = uris;
        if (contextUri) body.context_uri = contextUri;
        if (positionMs) body.position_ms = positionMs;

        return this.fetch(`/me/player/play?device_id=${deviceId}`, {
            method: 'PUT',
            body: JSON.stringify(body),
        });
    }

    // Pause playback
    async pause(deviceId: string) {
        return this.fetch(`/me/player/pause?device_id=${deviceId}`, {
            method: 'PUT',
        });
    }

    // Skip to next
    async skipToNext(deviceId: string) {
        return this.fetch(`/me/player/next?device_id=${deviceId}`, {
            method: 'POST',
        });
    }

    // Skip to previous
    async skipToPrevious(deviceId: string) {
        return this.fetch(`/me/player/previous?device_id=${deviceId}`, {
            method: 'POST',
        });
    }

    // Seek to position
    async seek(positionMs: number, deviceId: string) {
        return this.fetch(`/me/player/seek?position_ms=${positionMs}&device_id=${deviceId}`, {
            method: 'PUT',
        });
    }

    // Set volume
    async setVolume(volumePercent: number, deviceId: string) {
        return this.fetch(`/me/player/volume?volume_percent=${volumePercent}&device_id=${deviceId}`, {
            method: 'PUT',
        });
    }

    // Toggle shuffle
    async setShuffle(state: boolean, deviceId: string) {
        return this.fetch(`/me/player/shuffle?state=${state}&device_id=${deviceId}`, {
            method: 'PUT',
        });
    }

    // Set repeat mode
    async setRepeat(state: 'off' | 'track' | 'context', deviceId: string) {
        return this.fetch(`/me/player/repeat?state=${state}&device_id=${deviceId}`, {
            method: 'PUT',
        });
    }

    // Get current playback state
    async getPlaybackState() {
        return this.fetch<SpotifyPlaybackState>('/me/player');
    }

    // Get available devices
    async getDevices() {
        return this.fetch<{ devices: SpotifyDevice[] }>('/me/player/devices');
    }

    // Transfer playback to device
    async transferPlayback(deviceId: string, play = false) {
        return this.fetch('/me/player', {
            method: 'PUT',
            body: JSON.stringify({ device_ids: [deviceId], play }),
        });
    }

    // Save track to library
    async saveTrack(trackId: string) {
        return this.fetch(`/me/tracks?ids=${trackId}`, {
            method: 'PUT',
        });
    }

    // Remove track from library
    async removeTrack(trackId: string) {
        return this.fetch(`/me/tracks?ids=${trackId}`, {
            method: 'DELETE',
        });
    }

    // Check if track is saved
    async checkSavedTracks(trackIds: string[]) {
        return this.fetch<boolean[]>(`/me/tracks/contains?ids=${trackIds.join(',')}`);
    }

    // Get user's saved tracks
    async getSavedTracks(limit = 20, offset = 0) {
        return this.fetch<SpotifySavedTracksResponse>(
            `/me/tracks?limit=${limit}&offset=${offset}`
        );
    }

    // Get user profile
    async getMe() {
        return this.fetch<SpotifyUser>('/me');
    }
}

// Types for Spotify API responses
export interface SpotifyImage {
    url: string;
    height: number | null;
    width: number | null;
}

export interface SpotifyArtist {
    id: string;
    name: string;
    uri: string;
    images?: SpotifyImage[];
}

export interface SpotifyAlbum {
    id: string;
    name: string;
    uri: string;
    images: SpotifyImage[];
    release_date: string;
    artists: SpotifyArtist[];
}

export interface SpotifyTrack {
    id: string;
    name: string;
    uri: string;
    duration_ms: number;
    album: SpotifyAlbum;
    artists: SpotifyArtist[];
    preview_url: string | null;
    popularity: number;
}

export interface SpotifySearchResponse {
    tracks?: {
        items: SpotifyTrack[];
        total: number;
        limit: number;
        offset: number;
    };
    playlists?: {
        items: SpotifyPlaylist[];
        total: number;
    };
}

export interface SpotifyPlaylist {
    id: string;
    name: string;
    uri: string;
    images: SpotifyImage[];
    owner: { display_name: string };
    tracks: { total: number };
}

export interface SpotifyRecentlyPlayedResponse {
    items: Array<{
        track: SpotifyTrack;
        played_at: string;
    }>;
}

export interface SpotifyTopTracksResponse {
    items: SpotifyTrack[];
}

export interface SpotifyRecommendationsResponse {
    tracks: SpotifyTrack[];
}

export interface SpotifyNewReleasesResponse {
    albums: {
        items: SpotifyAlbum[];
    };
}

export interface SpotifyPlaybackState {
    device: SpotifyDevice;
    repeat_state: 'off' | 'track' | 'context';
    shuffle_state: boolean;
    is_playing: boolean;
    item: SpotifyTrack | null;
    progress_ms: number | null;
}

export interface SpotifyDevice {
    id: string;
    is_active: boolean;
    is_private_session: boolean;
    is_restricted: boolean;
    name: string;
    type: string;
    volume_percent: number;
}

export interface SpotifyUser {
    id: string;
    display_name: string;
    email: string;
    images: SpotifyImage[];
    product: 'free' | 'premium';
    country: string;
}

export interface SpotifySavedTracksResponse {
    items: Array<{
        added_at: string;
        track: SpotifyTrack;
    }>;
    total: number;
    limit: number;
    offset: number;
}

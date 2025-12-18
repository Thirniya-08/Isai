import { SpotifyTrack } from '@/lib/spotify';

// Admin Song type (stored in Firestore, not from Spotify)
export interface AdminSong {
    id: string;
    title: string;
    artistId: string;
    artistName: string;
    description: string; // Song description
    lyricist: string; // Lyricist name
    genreIds: string[];
    genreNames: string[]; // Genre names for display
    mood: string;
    language: string;
    duration: number; // in seconds
    audioUrl: string;
    artworkUrl: string | null;
    releaseDate: string;
    plays: number;
    likes: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

// Artist type
export interface Artist {
    id: string;
    name: string;
    bio: string;
    imageUrl: string | null;
    genres: string[];
    songCount: number;
    totalPlays: number;
    isVerified: boolean;
    createdAt: Date;
    updatedAt: Date;
}

// Genre type
export interface Genre {
    id: string;
    name: string;
    description: string;
    color: string; // gradient color code
    iconName: string;
    songCount: number;
    isActive: boolean;
}

// Mood type
export interface Mood {
    id: string;
    name: string;
    color: string;
    songCount: number;
}

// Analytics types
export interface DailyStats {
    date: string;
    activeUsers: number;
    totalPlays: number;
    totalListenTime: number; // in minutes
    newUsers: number;
}

export interface GenreStats {
    genreId: string;
    genreName: string;
    plays: number;
    percentage: number;
}

export interface TopUser {
    uid: string;
    displayName: string;
    email: string;
    photoURL: string | null;
    totalPlays: number;
    totalListenTime: number;
    lastActive: Date;
}

export interface TrendingSong {
    songId: string;
    title: string;
    artistName: string;
    artworkUrl: string | null;
    plays: number;
    playsChange: number; // percentage change from previous period
    rank: number;
    previousRank: number;
}

// Recommendation settings
export interface RecommendationWeights {
    playsWeight: number; // 0-1
    likesWeight: number; // 0-1
    recencyWeight: number; // 0-1
    lastUpdated: Date;
}

// Admin action log
export interface AdminAction {
    id: string;
    adminUid: string;
    adminEmail: string;
    action: 'create' | 'update' | 'delete' | 'refresh';
    entityType: 'song' | 'artist' | 'genre' | 'mood' | 'recommendation';
    entityId: string;
    details: string;
    timestamp: Date;
}

// Upload progress
export interface UploadProgress {
    fileName: string;
    progress: number; // 0-100
    status: 'pending' | 'uploading' | 'complete' | 'error';
    error?: string;
    downloadUrl?: string;
}

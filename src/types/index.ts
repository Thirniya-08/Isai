import { SpotifyTrack } from '@/lib/spotify';

// User preferences for Tamil music
export interface UserPreferences {
    genres: string[];
    artists: string[];
    languages: string[];
    decades: string[];
    moods: string[];
}

// User profile stored in Firestore
export interface UserProfile {
    uid: string;
    email: string;
    displayName: string;
    photoURL: string | null;
    preferences: UserPreferences | null;
    onboardingComplete: boolean;
    spotifyConnected: boolean;
    spotifyPremium: boolean;
    createdAt: Date;
    updatedAt: Date;
}

// Listening history entry
export interface ListeningHistoryEntry {
    trackId: string;
    trackName: string;
    artistName: string;
    albumName: string;
    albumImage: string;
    playedAt: Date;
    duration: number; // in ms
    listenedDuration: number; // how long they actually listened
    completed: boolean; // whether they listened to >90%
    skipped: boolean;
}

// User interaction stats
export interface UserInteraction {
    plays: number;
    totalListenTime: number;
    skips: number;
    likes: number;
    lastPlayed: Date;
    timeOfDayDistribution: {
        morning: number; // 6-12
        afternoon: number; // 12-17
        evening: number; // 17-21
        night: number; // 21-6
    };
}

// Playlist stored in Firestore
export interface Playlist {
    id: string;
    name: string;
    description: string;
    coverImage: string | null;
    ownerId: string;
    tracks: PlaylistTrack[];
    isPublic: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface PlaylistTrack {
    trackId: string;
    addedAt: Date;
    trackData: SpotifyTrack;
}

// Search history
export interface SearchQuery {
    query: string;
    timestamp: Date;
    resultsCount: number;
}

// Player state
export type RepeatMode = 'off' | 'track' | 'context';

export interface PlayerState {
    currentTrack: SpotifyTrack | null;
    queue: SpotifyTrack[];
    history: SpotifyTrack[];
    isPlaying: boolean;
    progress: number;
    duration: number;
    volume: number;
    isMuted: boolean;
    shuffle: boolean;
    repeat: RepeatMode;
    deviceId: string | null;
}

// Tamil music genres
export const TAMIL_GENRES = [
    'Film Songs',
    'Devotional',
    'Folk',
    'Classical',
    'Indie',
    'Hip Hop',
    'Rock',
    'Pop',
    'Romantic',
    'Sad Songs',
    'Party',
    'Melody',
];

// Tamil music decades
export const TAMIL_DECADES = [
    '1960s',
    '1970s',
    '1980s',
    '1990s',
    '2000s',
    '2010s',
    '2020s',
];

// Popular Tamil artists
export const POPULAR_TAMIL_ARTISTS = [
    'A.R. Rahman',
    'Anirudh Ravichander',
    'Yuvan Shankar Raja',
    'Harris Jayaraj',
    'D. Imman',
    'Sid Sriram',
    'G.V. Prakash Kumar',
    'Ilaiyaraaja',
    'S.P. Balasubrahmanyam',
    'K.S. Chithra',
    'Shankar Mahadevan',
    'Shreya Ghoshal',
    'Vijay Antony',
    'Santhosh Narayanan',
    'Deva',
    'Dhanush',
    'Haricharan',
    'Chinmayi',
    'Bombay Jayashri',
    'Karthik',
];

// Mood options
export const MOOD_OPTIONS = [
    'Happy',
    'Sad',
    'Energetic',
    'Romantic',
    'Relaxed',
    'Melancholic',
    'Party',
    'Devotional',
    'Nostalgic',
    'Motivational',
];

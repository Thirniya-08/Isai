import { collection, getDocs, query, orderBy, limit, doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { AdminSong, Artist, Genre, RecommendationWeights } from '@/types/admin';

// Fetch songs uploaded by admin for client display
export async function getAdminSongs(limitCount = 50): Promise<AdminSong[]> {
    try {
        // Simple query that doesn't require a composite index
        const songsQuery = query(
            collection(db, 'songs'),
            orderBy('createdAt', 'desc'),
            limit(limitCount)
        );
        const snapshot = await getDocs(songsQuery);

        // Filter active songs client-side to avoid index requirement
        const songs = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate() || new Date(),
            updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        })) as AdminSong[];

        // Filter to only active songs (default to true if not set)
        return songs.filter(song => song.isActive !== false);
    } catch (error) {
        console.error('Error fetching admin songs:', error);
        return [];
    }
}

// Get artists from Firestore
export async function getAdminArtists(): Promise<Artist[]> {
    try {
        const artistsQuery = query(collection(db, 'artists'), orderBy('name'));
        const snapshot = await getDocs(artistsQuery);

        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate() || new Date(),
            updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        })) as Artist[];
    } catch (error) {
        console.error('Error fetching artists:', error);
        return [];
    }
}

// Get genres from Firestore
export async function getAdminGenres(): Promise<Genre[]> {
    try {
        const genresQuery = query(collection(db, 'genres'));
        const snapshot = await getDocs(genresQuery);

        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
        })) as Genre[];
    } catch (error) {
        console.error('Error fetching genres:', error);
        return [];
    }
}

// Get recommendation weights from admin settings
export async function getRecommendationWeights(): Promise<RecommendationWeights | null> {
    try {
        const settingsDoc = await getDoc(doc(db, 'settings', 'recommendations'));
        if (!settingsDoc.exists()) {
            // Return default weights
            return {
                playsWeight: 0.4,
                likesWeight: 0.35,
                recencyWeight: 0.25,
                lastUpdated: new Date()
            };
        }

        const data = settingsDoc.data();
        return {
            playsWeight: data.playsWeight || 0.4,
            likesWeight: data.likesWeight || 0.35,
            recencyWeight: data.recencyWeight || 0.25,
            lastUpdated: data.lastUpdated?.toDate() || new Date()
        };
    } catch (error) {
        console.error('Error fetching recommendation weights:', error);
        return null;
    }
}

// Calculate recommendation score for a song based on weights
export function calculateRecommendationScore(
    song: AdminSong,
    weights: RecommendationWeights
): number {
    const now = new Date().getTime();
    const createdAt = song.createdAt instanceof Date ? song.createdAt.getTime() : new Date().getTime();
    const ageInDays = (now - createdAt) / (1000 * 60 * 60 * 24);

    // Normalize plays (0-100 scale)
    const playsScore = Math.min(song.plays / 100, 1) * 100;

    // Normalize likes (0-50 scale)
    const likesScore = Math.min(song.likes / 50, 1) * 100;

    // Recency score (newer = higher score, max 30 days)
    const recencyScore = Math.max(0, 100 - (ageInDays * 3.33));

    // Calculate weighted score
    const score = (
        playsScore * weights.playsWeight +
        likesScore * weights.likesWeight +
        recencyScore * weights.recencyWeight
    );

    return Math.round(score * 100) / 100;
}

// Get recommended songs based on weights and user preferences
export async function getRecommendedSongs(
    userPreferences?: { genres?: string[]; moods?: string[] },
    limitCount = 20
): Promise<AdminSong[]> {
    try {
        // Get all active songs
        const songs = await getAdminSongs(100);

        // Get recommendation weights
        const weights = await getRecommendationWeights();

        if (!weights || songs.length === 0) {
            return songs.slice(0, limitCount);
        }

        // Calculate scores for each song
        const scoredSongs = songs.map(song => ({
            song,
            score: calculateRecommendationScore(song, weights),
            // Bonus for matching user preferences
            preferenceBonus: userPreferences
                ? ((userPreferences.genres?.some(g => song.genreNames?.includes(g)) ? 20 : 0) +
                    (userPreferences.moods?.includes(song.mood) ? 15 : 0))
                : 0
        }));

        // Sort by combined score
        scoredSongs.sort((a, b) => (b.score + b.preferenceBonus) - (a.score + a.preferenceBonus));

        // Return top songs
        return scoredSongs.slice(0, limitCount).map(s => s.song);
    } catch (error) {
        console.error('Error getting recommended songs:', error);
        return [];
    }
}

// Get songs by genre
export async function getSongsByGenre(genreName: string, limitCount = 20): Promise<AdminSong[]> {
    try {
        const songs = await getAdminSongs(100);
        return songs
            .filter(song => song.genreNames?.includes(genreName))
            .slice(0, limitCount);
    } catch (error) {
        console.error('Error fetching songs by genre:', error);
        return [];
    }
}

// Get songs by mood
export async function getSongsByMood(mood: string, limitCount = 20): Promise<AdminSong[]> {
    try {
        const songs = await getAdminSongs(100);
        return songs
            .filter(song => song.mood === mood)
            .slice(0, limitCount);
    } catch (error) {
        console.error('Error fetching songs by mood:', error);
        return [];
    }
}

// Get songs by artist
export async function getSongsByArtist(artistId: string): Promise<AdminSong[]> {
    try {
        // Fetch all songs and filter by artist client-side to avoid index requirement
        const songs = await getAdminSongs(100);
        return songs.filter(song => song.artistId === artistId);
    } catch (error) {
        console.error('Error fetching songs by artist:', error);
        return [];
    }
}

// Get new releases (songs added in last 7 days)
export async function getNewReleases(limitCount = 20): Promise<AdminSong[]> {
    try {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const songs = await getAdminSongs(50);

        return songs
            .filter(song => song.createdAt >= sevenDaysAgo)
            .slice(0, limitCount);
    } catch (error) {
        console.error('Error fetching new releases:', error);
        return [];
    }
}

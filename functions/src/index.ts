import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

admin.initializeApp();

const db = admin.firestore();

// Types for user data
interface TrackStats {
    trackId: string;
    trackName: string;
    artistName: string;
    albumName: string;
    albumImage: string;
    plays: number;
    lastPlayed: admin.firestore.Timestamp;
}

interface ArtistStats {
    artistId: string;
    artistName: string;
    plays: number;
    lastPlayed: admin.firestore.Timestamp;
}

interface DailyStats {
    timeOfDay: {
        morning: number;
        afternoon: number;
        evening: number;
        night: number;
    };
    totalPlays: number;
    totalListenTime: number;
}

interface UserPreferences {
    genres: string[];
    artists: string[];
    moods: string[];
    decades: string[];
}

// Generate personalized recommendations for a user
export const getRecommendations = functions.https.onCall(async (data, context) => {
    // Check authentication
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    const userId = context.auth.uid;
    const limit = data.limit || 20;

    try {
        // Get user's preferences
        const userDoc = await db.collection('users').doc(userId).get();
        const preferences = userDoc.data()?.preferences as UserPreferences | undefined;

        // Get user's top tracks
        const topTracksSnapshot = await db
            .collection('users')
            .doc(userId)
            .collection('trackStats')
            .orderBy('plays', 'desc')
            .limit(10)
            .get();

        const topTracks = topTracksSnapshot.docs.map(doc => doc.data() as TrackStats);

        // Get user's top artists
        const topArtistsSnapshot = await db
            .collection('users')
            .doc(userId)
            .collection('artistStats')
            .orderBy('plays', 'desc')
            .limit(5)
            .get();

        const topArtists = topArtistsSnapshot.docs.map(doc => doc.data() as ArtistStats);

        // Get daily stats for time-based recommendations
        const dailyStatsDoc = await db
            .collection('users')
            .doc(userId)
            .collection('dailyStats')
            .doc('aggregate')
            .get();

        const dailyStats = dailyStatsDoc.data() as DailyStats | undefined;

        // Determine preferred time of day
        let preferredTimeOfDay = 'evening'; // default
        if (dailyStats?.timeOfDay) {
            const timeEntries = Object.entries(dailyStats.timeOfDay);
            preferredTimeOfDay = timeEntries.reduce((a, b) =>
                a[1] > b[1] ? a : b
            )[0];
        }

        // Generate recommendation seeds
        const seeds = {
            topTrackIds: topTracks.slice(0, 5).map(t => t.trackId),
            topArtistNames: topArtists.slice(0, 5).map(a => a.artistName),
            preferredGenres: preferences?.genres || [],
            preferredMoods: preferences?.moods || [],
            preferredTimeOfDay,
        };

        // For now, we'll return the seeds and search suggestions
        // In a production app, you'd call Spotify API from here with a server token
        const recommendations = {
            basedOn: {
                topTracks: topTracks.slice(0, 3).map(t => t.trackName),
                topArtists: topArtists.slice(0, 3).map(a => a.artistName),
                genres: preferences?.genres.slice(0, 3) || [],
            },
            searchSuggestions: generateSearchSuggestions(seeds, preferredTimeOfDay),
            timeOfDay: preferredTimeOfDay,
            limit,
        };

        return recommendations;
    } catch (error) {
        console.error('Error generating recommendations:', error);
        throw new functions.https.HttpsError('internal', 'Failed to generate recommendations');
    }
});

// Generate search suggestions based on user data
function generateSearchSuggestions(
    seeds: {
        topTrackIds: string[];
        topArtistNames: string[];
        preferredGenres: string[];
        preferredMoods: string[];
        preferredTimeOfDay: string;
    },
    timeOfDay: string
): string[] {
    const suggestions: string[] = [];

    // Time-based suggestions
    const timeBasedGenres: Record<string, string[]> = {
        morning: ['devotional', 'melody', 'classical'],
        afternoon: ['film songs', 'pop', 'indie'],
        evening: ['romantic', 'melody', 'soft rock'],
        night: ['sad songs', 'melody', 'romantic'],
    };

    const timeSuggestions = timeBasedGenres[timeOfDay] || timeBasedGenres.evening;
    timeSuggestions.forEach(genre => {
        suggestions.push(`tamil ${genre} songs`);
    });

    // Artist-based suggestions
    seeds.topArtistNames.slice(0, 3).forEach(artist => {
        suggestions.push(`${artist} tamil songs`);
    });

    // Genre-based suggestions
    seeds.preferredGenres.slice(0, 3).forEach(genre => {
        suggestions.push(`tamil ${genre.toLowerCase()}`);
    });

    // Mood-based suggestions
    seeds.preferredMoods.slice(0, 2).forEach(mood => {
        suggestions.push(`tamil ${mood.toLowerCase()} songs`);
    });

    return [...new Set(suggestions)].slice(0, 10);
}

// Update user listening statistics (triggered on play)
export const updateUserStats = functions.firestore
    .document('users/{userId}/listeningHistory/{entryId}')
    .onCreate(async (snap, context) => {
        const userId = context.params.userId;
        const entry = snap.data();

        try {
            // Update global user stats
            const userStatsRef = db.collection('users').doc(userId).collection('stats').doc('global');
            await userStatsRef.set({
                totalPlays: admin.firestore.FieldValue.increment(1),
                lastActive: admin.firestore.FieldValue.serverTimestamp(),
            }, { merge: true });

            console.log(`Updated stats for user ${userId}`);
        } catch (error) {
            console.error('Error updating user stats:', error);
        }
    });

// Get trending songs (based on global play counts)
export const getTrendingSongs = functions.https.onCall(async (data, context) => {
    const limit = data.limit || 20;
    const timeframe = data.timeframe || 'week'; // day, week, month

    try {
        // Calculate cutoff date based on timeframe
        const now = new Date();
        let cutoffDate: Date;

        switch (timeframe) {
            case 'day':
                cutoffDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
                break;
            case 'week':
                cutoffDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                break;
            case 'month':
                cutoffDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                break;
            default:
                cutoffDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        }

        // Get global track stats
        const globalStatsSnapshot = await db
            .collection('globalStats')
            .doc('tracks')
            .collection('items')
            .orderBy('plays', 'desc')
            .limit(limit)
            .get();

        const trendingTracks = globalStatsSnapshot.docs.map(doc => ({
            trackId: doc.id,
            ...doc.data(),
        }));

        return {
            timeframe,
            tracks: trendingTracks,
            generatedAt: now.toISOString(),
        };
    } catch (error) {
        console.error('Error getting trending songs:', error);
        throw new functions.https.HttpsError('internal', 'Failed to get trending songs');
    }
});

// Aggregate global track plays (runs on schedule)
export const aggregateGlobalPlays = functions.pubsub
    .schedule('every 1 hours')
    .onRun(async (context) => {
        console.log('Running global play aggregation...');

        try {
            // This would aggregate plays from all users
            // For production, you'd implement batch processing
            console.log('Global play aggregation completed');
        } catch (error) {
            console.error('Error in global play aggregation:', error);
        }
    });

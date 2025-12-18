import {
    collection,
    doc,
    setDoc,
    updateDoc,
    increment,
    serverTimestamp,
    addDoc,
    query,
    orderBy,
    limit,
    getDocs,
    where,
    Timestamp
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { SpotifyTrack } from '@/lib/spotify';
import { ListeningHistoryEntry, SearchQuery } from '@/types';

class TrackingService {
    // Get time of day category
    private getTimeOfDay(): 'morning' | 'afternoon' | 'evening' | 'night' {
        const hour = new Date().getHours();
        if (hour >= 6 && hour < 12) return 'morning';
        if (hour >= 12 && hour < 17) return 'afternoon';
        if (hour >= 17 && hour < 21) return 'evening';
        return 'night';
    }

    // Track when a song starts playing
    async trackPlay(userId: string, track: SpotifyTrack) {
        try {
            // Update play count for the track
            const trackStatsRef = doc(db, 'users', userId, 'trackStats', track.id);
            await setDoc(trackStatsRef, {
                trackId: track.id,
                trackName: track.name,
                artistName: track.artists.map(a => a.name).join(', '),
                albumName: track.album.name,
                albumImage: track.album.images[0]?.url || '',
                plays: increment(1),
                lastPlayed: serverTimestamp(),
                updatedAt: serverTimestamp(),
            }, { merge: true });

            // Update artist stats
            for (const artist of track.artists) {
                const artistStatsRef = doc(db, 'users', userId, 'artistStats', artist.id);
                await setDoc(artistStatsRef, {
                    artistId: artist.id,
                    artistName: artist.name,
                    plays: increment(1),
                    lastPlayed: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                }, { merge: true });
            }

            // Update time of day stats
            const timeOfDay = this.getTimeOfDay();
            const dailyStatsRef = doc(db, 'users', userId, 'dailyStats', 'aggregate');
            await setDoc(dailyStatsRef, {
                [`timeOfDay.${timeOfDay}`]: increment(1),
                totalPlays: increment(1),
                updatedAt: serverTimestamp(),
            }, { merge: true });

            // Add to listening history
            await addDoc(collection(db, 'users', userId, 'listeningHistory'), {
                trackId: track.id,
                trackName: track.name,
                artistName: track.artists.map(a => a.name).join(', '),
                albumName: track.album.name,
                albumImage: track.album.images[0]?.url || '',
                playedAt: serverTimestamp(),
                duration: track.duration_ms,
                listenedDuration: 0, // Will be updated when track ends
                completed: false,
                skipped: false,
            });

        } catch (error) {
            console.error('Error tracking play:', error);
        }
    }

    // Track when a song is skipped
    async trackSkip(userId: string, track: SpotifyTrack, listenedDuration: number) {
        try {
            const trackStatsRef = doc(db, 'users', userId, 'trackStats', track.id);
            await setDoc(trackStatsRef, {
                skips: increment(1),
                totalListenTime: increment(listenedDuration),
                updatedAt: serverTimestamp(),
            }, { merge: true });

            const dailyStatsRef = doc(db, 'users', userId, 'dailyStats', 'aggregate');
            await setDoc(dailyStatsRef, {
                totalSkips: increment(1),
                totalListenTime: increment(listenedDuration),
                updatedAt: serverTimestamp(),
            }, { merge: true });

        } catch (error) {
            console.error('Error tracking skip:', error);
        }
    }

    // Track when a song finishes (or is skipped after significant listening)
    async trackListeningComplete(
        userId: string,
        track: SpotifyTrack,
        listenedDuration: number,
        completed: boolean
    ) {
        try {
            const trackStatsRef = doc(db, 'users', userId, 'trackStats', track.id);
            await setDoc(trackStatsRef, {
                totalListenTime: increment(listenedDuration),
                completions: completed ? increment(1) : increment(0),
                updatedAt: serverTimestamp(),
            }, { merge: true });

            const dailyStatsRef = doc(db, 'users', userId, 'dailyStats', 'aggregate');
            await setDoc(dailyStatsRef, {
                totalListenTime: increment(listenedDuration),
                updatedAt: serverTimestamp(),
            }, { merge: true });

        } catch (error) {
            console.error('Error tracking listening complete:', error);
        }
    }

    // Track like/unlike
    async trackLike(userId: string, track: SpotifyTrack, isLiked: boolean) {
        try {
            const likedRef = doc(db, 'users', userId, 'likedTracks', track.id);

            if (isLiked) {
                await setDoc(likedRef, {
                    trackId: track.id,
                    trackName: track.name,
                    artistName: track.artists.map(a => a.name).join(', '),
                    albumName: track.album.name,
                    albumImage: track.album.images[0]?.url || '',
                    uri: track.uri,
                    duration: track.duration_ms,
                    likedAt: serverTimestamp(),
                });
            } else {
                // Mark as unliked instead of deleting (for analytics)
                await updateDoc(likedRef, {
                    unlikedAt: serverTimestamp(),
                    isLiked: false,
                });
            }

            // Update track stats
            const trackStatsRef = doc(db, 'users', userId, 'trackStats', track.id);
            await setDoc(trackStatsRef, {
                liked: isLiked,
                updatedAt: serverTimestamp(),
            }, { merge: true });

        } catch (error) {
            console.error('Error tracking like:', error);
        }
    }

    // Track search queries
    async trackSearch(userId: string, searchQuery: string, resultsCount: number) {
        try {
            await addDoc(collection(db, 'users', userId, 'searchHistory'), {
                query: searchQuery,
                timestamp: serverTimestamp(),
                resultsCount,
            });

        } catch (error) {
            console.error('Error tracking search:', error);
        }
    }

    // Track playlist additions
    async trackPlaylistAdd(userId: string, playlistId: string, track: SpotifyTrack) {
        try {
            await addDoc(collection(db, 'users', userId, 'playlistActions'), {
                action: 'add',
                playlistId,
                trackId: track.id,
                trackName: track.name,
                timestamp: serverTimestamp(),
            });

        } catch (error) {
            console.error('Error tracking playlist add:', error);
        }
    }

    // Get listening history
    async getListeningHistory(userId: string, limitCount = 50): Promise<ListeningHistoryEntry[]> {
        try {
            const q = query(
                collection(db, 'users', userId, 'listeningHistory'),
                orderBy('playedAt', 'desc'),
                limit(limitCount)
            );

            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({
                ...doc.data(),
                playedAt: doc.data().playedAt?.toDate() || new Date(),
            })) as ListeningHistoryEntry[];

        } catch (error) {
            console.error('Error getting listening history:', error);
            return [];
        }
    }

    // Get top tracks
    async getTopTracks(userId: string, limitCount = 10) {
        try {
            const q = query(
                collection(db, 'users', userId, 'trackStats'),
                orderBy('plays', 'desc'),
                limit(limitCount)
            );

            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => doc.data());

        } catch (error) {
            console.error('Error getting top tracks:', error);
            return [];
        }
    }

    // Get top artists
    async getTopArtists(userId: string, limitCount = 10) {
        try {
            const q = query(
                collection(db, 'users', userId, 'artistStats'),
                orderBy('plays', 'desc'),
                limit(limitCount)
            );

            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => doc.data());

        } catch (error) {
            console.error('Error getting top artists:', error);
            return [];
        }
    }

    // Get recent searches
    async getRecentSearches(userId: string, limitCount = 10): Promise<SearchQuery[]> {
        try {
            const q = query(
                collection(db, 'users', userId, 'searchHistory'),
                orderBy('timestamp', 'desc'),
                limit(limitCount)
            );

            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({
                query: doc.data().query,
                timestamp: doc.data().timestamp?.toDate() || new Date(),
                resultsCount: doc.data().resultsCount,
            }));

        } catch (error) {
            console.error('Error getting recent searches:', error);
            return [];
        }
    }

    // Get liked tracks
    async getLikedTracks(userId: string, limitCount = 50) {
        try {
            const q = query(
                collection(db, 'users', userId, 'likedTracks'),
                where('isLiked', '!=', false),
                orderBy('isLiked'),
                orderBy('likedAt', 'desc'),
                limit(limitCount)
            );

            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => doc.data());

        } catch (error) {
            console.error('Error getting liked tracks:', error);
            return [];
        }
    }
}

export const trackingService = new TrackingService();

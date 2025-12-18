import { doc, getDoc, collection, getDocs, addDoc, updateDoc, deleteDoc, query, where, orderBy, limit, serverTimestamp, Timestamp } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { db } from './firebase';
import { AdminSong, Artist, Genre, Mood, RecommendationWeights, AdminAction } from '@/types/admin';

// Check if a user is an admin
export async function isAdmin(uid: string): Promise<boolean> {
    try {
        const adminDoc = await getDoc(doc(db, 'admins', uid));
        return adminDoc.exists();
    } catch (error) {
        console.error('Error checking admin status:', error);
        return false;
    }
}

// Initialize Firebase Storage (lazy import to avoid issues in client files)
let storage: any = null;
async function getStorage() {
    if (!storage) {
        const { getStorage: initStorage } = await import('firebase/storage');
        const { getApp } = await import('firebase/app');
        storage = initStorage(getApp());
    }
    return storage;
}

// ==================== SONG MANAGEMENT ====================

export async function getSongs(limitCount = 100): Promise<AdminSong[]> {
    const songsRef = collection(db, 'songs');
    const q = query(songsRef, orderBy('createdAt', 'desc'), limit(limitCount));
    const snapshot = await getDocs(q);

    return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: (doc.data().createdAt as Timestamp)?.toDate() || new Date(),
        updatedAt: (doc.data().updatedAt as Timestamp)?.toDate() || new Date(),
    })) as AdminSong[];
}

export async function createSong(song: Omit<AdminSong, 'id' | 'createdAt' | 'updatedAt' | 'plays' | 'likes'>): Promise<string> {
    const songsRef = collection(db, 'songs');
    const docRef = await addDoc(songsRef, {
        ...song,
        plays: 0,
        likes: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
    return docRef.id;
}

export async function updateSong(id: string, updates: Partial<AdminSong>): Promise<void> {
    const songRef = doc(db, 'songs', id);
    await updateDoc(songRef, {
        ...updates,
        updatedAt: serverTimestamp(),
    });
}

export async function deleteSong(id: string): Promise<void> {
    const songRef = doc(db, 'songs', id);
    const songDoc = await getDoc(songRef);

    if (songDoc.exists()) {
        const data = songDoc.data();
        const storageInstance = await getStorage();

        // Delete audio file from storage
        if (data.audioUrl) {
            try {
                const audioRef = ref(storageInstance, data.audioUrl);
                await deleteObject(audioRef);
            } catch (e) {
                console.error('Error deleting audio file:', e);
            }
        }

        // Delete artwork from storage
        if (data.artworkUrl) {
            try {
                const artRef = ref(storageInstance, data.artworkUrl);
                await deleteObject(artRef);
            } catch (e) {
                console.error('Error deleting artwork:', e);
            }
        }
    }

    await deleteDoc(songRef);
}

// Upload file to Firebase Storage with progress
export async function uploadFile(
    file: File,
    path: string,
    onProgress?: (progress: number) => void
): Promise<string> {
    const storageInstance = await getStorage();
    const storageRef = ref(storageInstance, path);
    const uploadTask = uploadBytesResumable(storageRef, file);

    return new Promise((resolve, reject) => {
        uploadTask.on(
            'state_changed',
            (snapshot) => {
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                onProgress?.(progress);
            },
            (error) => {
                reject(error);
            },
            async () => {
                const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
                resolve(downloadUrl);
            }
        );
    });
}

// ==================== ARTIST MANAGEMENT ====================

export async function getArtists(): Promise<Artist[]> {
    const artistsRef = collection(db, 'artists');
    const q = query(artistsRef, orderBy('name'));
    const snapshot = await getDocs(q);

    return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: (doc.data().createdAt as Timestamp)?.toDate() || new Date(),
        updatedAt: (doc.data().updatedAt as Timestamp)?.toDate() || new Date(),
    })) as Artist[];
}

export async function createArtist(artist: Omit<Artist, 'id' | 'createdAt' | 'updatedAt' | 'songCount' | 'totalPlays'>): Promise<string> {
    const artistsRef = collection(db, 'artists');
    const docRef = await addDoc(artistsRef, {
        ...artist,
        songCount: 0,
        totalPlays: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
    return docRef.id;
}

export async function updateArtist(id: string, updates: Partial<Artist>): Promise<void> {
    const artistRef = doc(db, 'artists', id);
    await updateDoc(artistRef, {
        ...updates,
        updatedAt: serverTimestamp(),
    });
}

export async function deleteArtist(id: string): Promise<void> {
    await deleteDoc(doc(db, 'artists', id));
}

// ==================== GENRE MANAGEMENT ====================

export async function getGenres(): Promise<Genre[]> {
    const genresRef = collection(db, 'genres');
    const snapshot = await getDocs(genresRef);

    return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
    })) as Genre[];
}

export async function createGenre(genre: Omit<Genre, 'id' | 'songCount'>): Promise<string> {
    const genresRef = collection(db, 'genres');
    const docRef = await addDoc(genresRef, {
        ...genre,
        songCount: 0,
    });
    return docRef.id;
}

export async function updateGenre(id: string, updates: Partial<Genre>): Promise<void> {
    await updateDoc(doc(db, 'genres', id), updates);
}

export async function deleteGenre(id: string): Promise<void> {
    await deleteDoc(doc(db, 'genres', id));
}

// ==================== MOOD MANAGEMENT ====================

export async function getMoods(): Promise<Mood[]> {
    const moodsRef = collection(db, 'moods');
    const snapshot = await getDocs(moodsRef);

    return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
    })) as Mood[];
}

export async function createMood(mood: Omit<Mood, 'id' | 'songCount'>): Promise<string> {
    const moodsRef = collection(db, 'moods');
    const docRef = await addDoc(moodsRef, {
        ...mood,
        songCount: 0,
    });
    return docRef.id;
}

export async function updateMood(id: string, updates: Partial<Mood>): Promise<void> {
    await updateDoc(doc(db, 'moods', id), updates);
}

export async function deleteMood(id: string): Promise<void> {
    await deleteDoc(doc(db, 'moods', id));
}

// ==================== ANALYTICS ====================

export async function getAnalyticsOverview() {
    const analyticsDoc = await getDoc(doc(db, 'analytics', 'overview'));
    return analyticsDoc.exists() ? analyticsDoc.data() : null;
}

export async function getDailyStats(days = 30) {
    const statsRef = collection(db, 'analytics', 'daily', 'stats');
    const q = query(statsRef, orderBy('date', 'desc'), limit(days));
    const snapshot = await getDocs(q);

    return snapshot.docs.map(doc => doc.data());
}

// ==================== RECOMMENDATION SETTINGS ====================

export async function getRecommendationWeights(): Promise<RecommendationWeights | null> {
    const doc$ = await getDoc(doc(db, 'settings', 'recommendations'));
    if (!doc$.exists()) return null;

    const data = doc$.data();
    return {
        ...data,
        lastUpdated: (data.lastUpdated as Timestamp)?.toDate() || new Date(),
    } as RecommendationWeights;
}

export async function updateRecommendationWeights(weights: Partial<RecommendationWeights>): Promise<void> {
    await updateDoc(doc(db, 'settings', 'recommendations'), {
        ...weights,
        lastUpdated: serverTimestamp(),
    });
}

// ==================== ADMIN ACTION LOGGING ====================

export async function logAdminAction(action: Omit<AdminAction, 'id' | 'timestamp'>): Promise<void> {
    const logsRef = collection(db, 'adminLogs');
    await addDoc(logsRef, {
        ...action,
        timestamp: serverTimestamp(),
    });
}

export async function getRecentAdminActions(limitCount = 50): Promise<AdminAction[]> {
    const logsRef = collection(db, 'adminLogs');
    const q = query(logsRef, orderBy('timestamp', 'desc'), limit(limitCount));
    const snapshot = await getDocs(q);

    return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: (doc.data().timestamp as Timestamp)?.toDate() || new Date(),
    })) as AdminAction[];
}

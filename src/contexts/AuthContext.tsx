'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
    User,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signInWithPopup,
    signOut as firebaseSignOut,
    onAuthStateChanged,
    updateProfile
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider } from '@/lib/firebase';
import { UserProfile, UserPreferences } from '@/types';

interface AuthContextType {
    user: User | null;
    userProfile: UserProfile | null;
    loading: boolean;
    spotifyToken: string | null;
    isSpotifyConnected: boolean;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (email: string, password: string, displayName: string) => Promise<void>;
    signInWithGoogle: () => Promise<void>;
    signOut: () => Promise<void>;
    updateUserPreferences: (preferences: UserPreferences) => Promise<void>;
    completeOnboarding: (preferences: UserPreferences) => Promise<void>;
    refreshSpotifyToken: () => Promise<string | null>;
    disconnectSpotify: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [spotifyToken, setSpotifyToken] = useState<string | null>(null);

    // Fetch Spotify token from server
    const fetchSpotifyToken = useCallback(async () => {
        try {
            const response = await fetch('/api/auth/spotify/token');
            const data = await response.json();
            setSpotifyToken(data.accessToken);
            return data.accessToken;
        } catch (error) {
            console.error('Error fetching Spotify token:', error);
            return null;
        }
    }, []);

    // Refresh Spotify token
    const refreshSpotifyToken = useCallback(async () => {
        try {
            const response = await fetch('/api/auth/spotify/refresh', { method: 'POST' });
            if (!response.ok) throw new Error('Failed to refresh token');
            const data = await response.json();
            setSpotifyToken(data.access_token);
            return data.access_token;
        } catch (error) {
            console.error('Error refreshing Spotify token:', error);
            setSpotifyToken(null);
            return null;
        }
    }, []);

    // Disconnect Spotify
    const disconnectSpotify = useCallback(async () => {
        try {
            await fetch('/api/auth/spotify/token', { method: 'DELETE' });
            setSpotifyToken(null);
            if (userProfile) {
                await updateDoc(doc(db, 'users', userProfile.uid), {
                    spotifyConnected: false,
                    updatedAt: serverTimestamp(),
                });
                setUserProfile({ ...userProfile, spotifyConnected: false });
            }
        } catch (error) {
            console.error('Error disconnecting Spotify:', error);
        }
    }, [userProfile]);

    // Fetch user profile from Firestore
    const fetchUserProfile = useCallback(async (uid: string) => {
        const docRef = doc(db, 'users', uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            setUserProfile({
                ...data,
                uid,
                createdAt: data.createdAt?.toDate() || new Date(),
                updatedAt: data.updatedAt?.toDate() || new Date(),
            } as UserProfile);
        }
        return docSnap.exists();
    }, []);

    // Create user profile in Firestore
    const createUserProfile = useCallback(async (user: User) => {
        const profile: Omit<UserProfile, 'createdAt' | 'updatedAt'> = {
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || 'User',
            photoURL: user.photoURL,
            preferences: null,
            onboardingComplete: false,
            spotifyConnected: false,
            spotifyPremium: false,
        };

        await setDoc(doc(db, 'users', user.uid), {
            ...profile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        });

        setUserProfile({
            ...profile,
            createdAt: new Date(),
            updatedAt: new Date(),
        });
    }, []);

    // Listen to auth state changes
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            setUser(user);

            if (user) {
                const exists = await fetchUserProfile(user.uid);
                if (!exists) {
                    await createUserProfile(user);
                }
                await fetchSpotifyToken();
            } else {
                setUserProfile(null);
                setSpotifyToken(null);
            }

            setLoading(false);
        });

        return () => unsubscribe();
    }, [fetchUserProfile, createUserProfile, fetchSpotifyToken]);

    // Auth methods
    const signIn = async (email: string, password: string) => {
        await signInWithEmailAndPassword(auth, email, password);
    };

    const signUp = async (email: string, password: string, displayName: string) => {
        const { user } = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(user, { displayName });
        await createUserProfile(user);
    };

    const signInWithGoogle = async () => {
        const { user } = await signInWithPopup(auth, googleProvider);
        const exists = await fetchUserProfile(user.uid);
        if (!exists) {
            await createUserProfile(user);
        }
    };

    const signOut = async () => {
        await disconnectSpotify();
        await firebaseSignOut(auth);
        setUserProfile(null);
    };

    const updateUserPreferences = async (preferences: UserPreferences) => {
        if (!user) throw new Error('No user logged in');

        await updateDoc(doc(db, 'users', user.uid), {
            preferences,
            updatedAt: serverTimestamp(),
        });

        setUserProfile((prev) => prev ? { ...prev, preferences } : null);
    };

    const completeOnboarding = async (preferences: UserPreferences) => {
        if (!user) throw new Error('No user logged in');

        await updateDoc(doc(db, 'users', user.uid), {
            preferences,
            onboardingComplete: true,
            updatedAt: serverTimestamp(),
        });

        setUserProfile((prev) => prev ? {
            ...prev,
            preferences,
            onboardingComplete: true
        } : null);
    };

    const value: AuthContextType = {
        user,
        userProfile,
        loading,
        spotifyToken,
        isSpotifyConnected: !!spotifyToken,
        signIn,
        signUp,
        signInWithGoogle,
        signOut,
        updateUserPreferences,
        completeOnboarding,
        refreshSpotifyToken,
        disconnectSpotify,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

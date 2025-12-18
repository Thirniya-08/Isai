'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { getSpotifyAuthUrl } from '@/lib/spotify';
import {
    TAMIL_GENRES,
    POPULAR_TAMIL_ARTISTS,
    MOOD_OPTIONS,
    UserPreferences
} from '@/types';
import { User, Music, Check, ExternalLink, LogOut } from 'lucide-react';

export default function ProfilePage() {
    const {
        user,
        userProfile,
        updateUserPreferences,
        isSpotifyConnected,
        disconnectSpotify,
        signOut
    } = useAuth();

    const [isEditing, setIsEditing] = useState(false);
    const [selectedGenres, setSelectedGenres] = useState<string[]>(
        userProfile?.preferences?.genres || []
    );
    const [selectedArtists, setSelectedArtists] = useState<string[]>(
        userProfile?.preferences?.artists || []
    );
    const [selectedMoods, setSelectedMoods] = useState<string[]>(
        userProfile?.preferences?.moods || []
    );
    const [saving, setSaving] = useState(false);

    const toggleItem = (item: string, list: string[], setList: (items: string[]) => void) => {
        if (list.includes(item)) {
            setList(list.filter(i => i !== item));
        } else {
            setList([...list, item]);
        }
    };

    const handleSavePreferences = async () => {
        setSaving(true);
        try {
            const preferences: UserPreferences = {
                genres: selectedGenres,
                artists: selectedArtists,
                languages: ['Tamil'],
                decades: userProfile?.preferences?.decades || [],
                moods: selectedMoods,
            };
            await updateUserPreferences(preferences);
            setIsEditing(false);
        } catch (error) {
            console.error('Error saving preferences:', error);
        } finally {
            setSaving(false);
        }
    };

    const handleSpotifyConnect = () => {
        window.location.href = getSpotifyAuthUrl();
    };

    return (
        <div className="p-6 lg:p-8 max-w-4xl">
            {/* Profile Header */}
            <header className="mb-8">
                <div className="flex items-center gap-6">
                    <div className="w-32 h-32 rounded-full bg-[var(--background-highlight)] flex items-center justify-center overflow-hidden">
                        {userProfile?.photoURL ? (
                            <img
                                src={userProfile.photoURL}
                                alt={userProfile.displayName}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <User className="w-16 h-16 text-[var(--foreground-muted)]" />
                        )}
                    </div>
                    <div>
                        <p className="text-sm font-medium uppercase tracking-wider text-[var(--foreground-muted)] mb-1">
                            Profile
                        </p>
                        <h1 className="text-4xl font-bold mb-2">
                            {userProfile?.displayName}
                        </h1>
                        <p className="text-[var(--foreground-muted)]">
                            {user?.email}
                        </p>
                    </div>
                </div>
            </header>

            {/* Spotify Connection */}
            <section className="mb-8 p-6 bg-[var(--background-card)] rounded-xl">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-[#1DB954] rounded-full flex items-center justify-center">
                            <svg className="w-6 h-6 text-black" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="font-semibold">Spotify</h3>
                            <p className="text-sm text-[var(--foreground-muted)]">
                                {isSpotifyConnected
                                    ? 'Connected - Full playback enabled'
                                    : 'Connect for full song playback'}
                            </p>
                        </div>
                    </div>
                    {isSpotifyConnected ? (
                        <button
                            onClick={disconnectSpotify}
                            className="px-4 py-2 border border-[var(--border)] rounded-full text-sm hover:bg-[var(--background-highlight)] transition-colors"
                        >
                            Disconnect
                        </button>
                    ) : (
                        <button
                            onClick={handleSpotifyConnect}
                            className="flex items-center gap-2 px-4 py-2 bg-[#1DB954] hover:bg-[#1ed760] text-black font-medium rounded-full transition-colors"
                        >
                            Connect
                            <ExternalLink className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </section>

            {/* Music Preferences */}
            <section className="mb-8">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <Music className="w-5 h-5 text-[var(--accent-primary)]" />
                        <h2 className="text-xl font-bold">Music Preferences</h2>
                    </div>
                    {!isEditing ? (
                        <button
                            onClick={() => setIsEditing(true)}
                            className="px-4 py-2 border border-[var(--border)] rounded-full text-sm hover:bg-[var(--background-highlight)] transition-colors"
                        >
                            Edit
                        </button>
                    ) : (
                        <div className="flex gap-2">
                            <button
                                onClick={() => setIsEditing(false)}
                                className="px-4 py-2 text-[var(--foreground-muted)] text-sm hover:text-white transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSavePreferences}
                                disabled={saving}
                                className="px-4 py-2 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-black font-medium rounded-full text-sm transition-colors disabled:opacity-50"
                            >
                                {saving ? 'Saving...' : 'Save'}
                            </button>
                        </div>
                    )}
                </div>

                {/* Genres */}
                <div className="mb-6">
                    <h3 className="text-sm font-medium text-[var(--foreground-muted)] mb-3">
                        Favorite Genres
                    </h3>
                    <div className="flex flex-wrap gap-2">
                        {isEditing ? (
                            TAMIL_GENRES.map((genre) => (
                                <button
                                    key={genre}
                                    onClick={() => toggleItem(genre, selectedGenres, setSelectedGenres)}
                                    className={`px-3 py-1.5 rounded-full text-sm transition-all ${selectedGenres.includes(genre)
                                            ? 'bg-[var(--accent-primary)] text-black'
                                            : 'bg-[var(--background-card)] hover:bg-[var(--background-highlight)]'
                                        }`}
                                >
                                    {genre}
                                    {selectedGenres.includes(genre) && (
                                        <Check className="w-3 h-3 inline ml-1" />
                                    )}
                                </button>
                            ))
                        ) : (
                            userProfile?.preferences?.genres.map((genre) => (
                                <span
                                    key={genre}
                                    className="px-3 py-1.5 rounded-full text-sm bg-[var(--background-card)]"
                                >
                                    {genre}
                                </span>
                            ))
                        )}
                    </div>
                </div>

                {/* Artists */}
                <div className="mb-6">
                    <h3 className="text-sm font-medium text-[var(--foreground-muted)] mb-3">
                        Favorite Artists
                    </h3>
                    <div className="flex flex-wrap gap-2">
                        {isEditing ? (
                            POPULAR_TAMIL_ARTISTS.map((artist) => (
                                <button
                                    key={artist}
                                    onClick={() => toggleItem(artist, selectedArtists, setSelectedArtists)}
                                    className={`px-3 py-1.5 rounded-full text-sm transition-all ${selectedArtists.includes(artist)
                                            ? 'bg-[var(--accent-primary)] text-black'
                                            : 'bg-[var(--background-card)] hover:bg-[var(--background-highlight)]'
                                        }`}
                                >
                                    {artist}
                                    {selectedArtists.includes(artist) && (
                                        <Check className="w-3 h-3 inline ml-1" />
                                    )}
                                </button>
                            ))
                        ) : (
                            userProfile?.preferences?.artists.map((artist) => (
                                <span
                                    key={artist}
                                    className="px-3 py-1.5 rounded-full text-sm bg-[var(--background-card)]"
                                >
                                    {artist}
                                </span>
                            ))
                        )}
                    </div>
                </div>

                {/* Moods */}
                <div>
                    <h3 className="text-sm font-medium text-[var(--foreground-muted)] mb-3">
                        Listening Moods
                    </h3>
                    <div className="flex flex-wrap gap-2">
                        {isEditing ? (
                            MOOD_OPTIONS.map((mood) => (
                                <button
                                    key={mood}
                                    onClick={() => toggleItem(mood, selectedMoods, setSelectedMoods)}
                                    className={`px-3 py-1.5 rounded-full text-sm transition-all ${selectedMoods.includes(mood)
                                            ? 'bg-[var(--accent-primary)] text-black'
                                            : 'bg-[var(--background-card)] hover:bg-[var(--background-highlight)]'
                                        }`}
                                >
                                    {mood}
                                    {selectedMoods.includes(mood) && (
                                        <Check className="w-3 h-3 inline ml-1" />
                                    )}
                                </button>
                            ))
                        ) : (
                            userProfile?.preferences?.moods.map((mood) => (
                                <span
                                    key={mood}
                                    className="px-3 py-1.5 rounded-full text-sm bg-[var(--background-card)]"
                                >
                                    {mood}
                                </span>
                            ))
                        )}
                    </div>
                </div>
            </section>

            {/* Sign Out */}
            <section className="pt-6 border-t border-[var(--border)]">
                <button
                    onClick={signOut}
                    className="flex items-center gap-2 text-[var(--error)] hover:underline"
                >
                    <LogOut className="w-4 h-4" />
                    Sign out
                </button>
            </section>
        </div>
    );
}

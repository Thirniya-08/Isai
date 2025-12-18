'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { SpotifyApi, SpotifyTrack } from '@/lib/spotify';
import { SongCard } from '@/components/song/SongCard';
import { trackingService } from '@/services/trackingService';
import { Heart, Play, Shuffle } from 'lucide-react';
import { usePlayer } from '@/contexts/PlayerContext';

export default function LikedSongsPage() {
    const { spotifyToken, userProfile } = useAuth();
    const { play } = usePlayer();

    const [likedTracks, setLikedTracks] = useState<SpotifyTrack[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadLikedSongs = async () => {
            if (!spotifyToken) {
                setLoading(false);
                return;
            }

            try {
                const api = new SpotifyApi(spotifyToken);
                const response = await api.getSavedTracks(50);
                setLikedTracks(response.items.map(item => item.track));
            } catch (error) {
                console.error('Error loading liked songs:', error);
                // Fall back to local Firestore data
                if (userProfile) {
                    const localLiked = await trackingService.getLikedTracks(userProfile.uid);
                    // Note: localLiked doesn't have full SpotifyTrack data
                    // This would need track fetching to fully work
                }
            } finally {
                setLoading(false);
            }
        };

        loadLikedSongs();
    }, [spotifyToken, userProfile]);

    const handlePlayAll = () => {
        if (likedTracks.length > 0) {
            play(likedTracks[0], likedTracks.slice(1));
        }
    };

    const handleShufflePlay = () => {
        if (likedTracks.length > 0) {
            const shuffled = [...likedTracks].sort(() => Math.random() - 0.5);
            play(shuffled[0], shuffled.slice(1));
        }
    };

    // Calculate total duration
    const totalDuration = likedTracks.reduce((acc, track) => acc + track.duration_ms, 0);
    const hours = Math.floor(totalDuration / 3600000);
    const minutes = Math.floor((totalDuration % 3600000) / 60000);

    return (
        <div className="p-6 lg:p-8">
            {/* Header with gradient background */}
            <header className="relative rounded-lg overflow-hidden mb-6">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-600 via-purple-700 to-indigo-800" />
                <div className="relative p-8 flex items-end gap-6">
                    <div className="w-48 h-48 bg-gradient-to-br from-purple-400 to-purple-700 rounded-lg shadow-xl flex items-center justify-center">
                        <Heart className="w-20 h-20 text-white fill-current" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium uppercase tracking-wider mb-2">Playlist</p>
                        <h1 className="text-5xl font-bold mb-4">Liked Songs</h1>
                        <p className="text-[var(--foreground-muted)]">
                            {userProfile?.displayName} • {likedTracks.length} songs
                            {hours > 0 && `, ${hours} hr ${minutes} min`}
                            {hours === 0 && minutes > 0 && `, ${minutes} min`}
                        </p>
                    </div>
                </div>
            </header>

            {/* Action buttons */}
            <div className="flex items-center gap-4 mb-6">
                <button
                    onClick={handlePlayAll}
                    disabled={likedTracks.length === 0}
                    className="w-14 h-14 rounded-full bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] flex items-center justify-center hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <Play className="w-6 h-6 text-black ml-1" />
                </button>
                <button
                    onClick={handleShufflePlay}
                    disabled={likedTracks.length === 0}
                    className="p-3 text-[var(--foreground-muted)] hover:text-white transition-colors disabled:opacity-50"
                >
                    <Shuffle className="w-6 h-6" />
                </button>
            </div>

            {/* Songs List */}
            <section>
                {loading ? (
                    <div className="space-y-2">
                        {Array.from({ length: 10 }).map((_, i) => (
                            <div key={i} className="flex items-center gap-4 p-2">
                                <div className="w-8 text-center">
                                    <div className="h-4 w-4 rounded skeleton mx-auto" />
                                </div>
                                <div className="w-10 h-10 rounded skeleton" />
                                <div className="flex-1">
                                    <div className="h-4 rounded skeleton mb-2 w-48" />
                                    <div className="h-3 rounded skeleton w-32" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : likedTracks.length > 0 ? (
                    <div className="space-y-1">
                        {likedTracks.map((track, index) => (
                            <SongCard
                                key={track.id}
                                track={track}
                                index={index}
                                showIndex={true}
                                queue={likedTracks}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12">
                        <Heart className="w-16 h-16 text-[var(--foreground-muted)] mx-auto mb-4" />
                        <h3 className="text-xl font-bold mb-2">Songs you like will appear here</h3>
                        <p className="text-[var(--foreground-muted)]">
                            Save songs by tapping the heart icon.
                        </p>
                    </div>
                )}
            </section>
        </div>
    );
}

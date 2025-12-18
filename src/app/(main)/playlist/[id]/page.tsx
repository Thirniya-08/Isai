'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { SpotifyApi, SpotifyTrack } from '@/lib/spotify';
import { Playlist, PlaylistTrack } from '@/types';
import { SongCard } from '@/components/song/SongCard';
import { trackingService } from '@/services/trackingService';
import {
    Play,
    Shuffle,
    MoreHorizontal,
    Clock,
    Music,
    Trash2,
    Edit2
} from 'lucide-react';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';

export default function PlaylistPage() {
    const params = useParams();
    const router = useRouter();
    const { userProfile, spotifyToken } = useAuth();
    const { play } = usePlayer();

    const playlistId = params.id as string;

    const [playlist, setPlaylist] = useState<Playlist | null>(null);
    const [tracks, setTracks] = useState<SpotifyTrack[]>([]);
    const [loading, setLoading] = useState(true);

    // Load playlist
    useEffect(() => {
        const loadPlaylist = async () => {
            if (!playlistId) return;

            try {
                const docRef = doc(db, 'playlists', playlistId);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    const data = docSnap.data();
                    setPlaylist({
                        id: docSnap.id,
                        ...data,
                        createdAt: data.createdAt?.toDate() || new Date(),
                        updatedAt: data.updatedAt?.toDate() || new Date(),
                    } as Playlist);

                    // Fetch track details from Spotify
                    if (data.tracks && data.tracks.length > 0 && spotifyToken) {
                        // Handle both old format (id) and new format (trackId)
                        const trackIds = data.tracks.map((t: { trackId?: string; id?: string }) => t.trackId || t.id).filter(Boolean);
                        if (trackIds.length > 0) {
                            const api = new SpotifyApi(spotifyToken);
                            const response = await api.getTracks(trackIds.slice(0, 50)); // Spotify limits to 50
                            setTracks(response.tracks.filter(Boolean));
                        }
                    }
                } else {
                    router.push('/library');
                }
            } catch (error) {
                console.error('Error loading playlist:', error);
            } finally {
                setLoading(false);
            }
        };

        loadPlaylist();
    }, [playlistId, spotifyToken, router]);

    const handlePlayAll = () => {
        if (tracks.length > 0) {
            play(tracks[0], tracks.slice(1));
        }
    };

    const handleShufflePlay = () => {
        if (tracks.length > 0) {
            const shuffled = [...tracks].sort(() => Math.random() - 0.5);
            play(shuffled[0], shuffled.slice(1));
        }
    };

    const handleRemoveTrack = async (trackId: string) => {
        if (!playlist || !userProfile || playlist.ownerId !== userProfile.uid) return;

        try {
            const trackToRemove = playlist.tracks.find(t => t.trackId === trackId);
            if (!trackToRemove) return;

            await updateDoc(doc(db, 'playlists', playlist.id), {
                tracks: arrayRemove(trackToRemove),
                updatedAt: serverTimestamp(),
            });

            setPlaylist({
                ...playlist,
                tracks: playlist.tracks.filter(t => t.trackId !== trackId),
            });
            setTracks(tracks.filter(t => t.id !== trackId));
        } catch (error) {
            console.error('Error removing track:', error);
        }
    };

    // Calculate total duration
    const totalDuration = tracks.reduce((acc, track) => acc + track.duration_ms, 0);
    const hours = Math.floor(totalDuration / 3600000);
    const minutes = Math.floor((totalDuration % 3600000) / 60000);

    if (loading) {
        return (
            <div className="p-6 lg:p-8">
                <div className="flex items-end gap-6 mb-8">
                    <div className="w-48 h-48 skeleton rounded" />
                    <div className="flex-1">
                        <div className="h-4 w-20 skeleton rounded mb-3" />
                        <div className="h-12 w-64 skeleton rounded mb-3" />
                        <div className="h-4 w-40 skeleton rounded" />
                    </div>
                </div>
            </div>
        );
    }

    if (!playlist) {
        return (
            <div className="p-6 lg:p-8 text-center py-12">
                <p className="text-[var(--foreground-muted)]">Playlist not found</p>
            </div>
        );
    }

    const isOwner = userProfile?.uid === playlist.ownerId;

    return (
        <div className="p-6 lg:p-8">
            {/* Header */}
            <header className="flex items-end gap-6 mb-6">
                <div className="w-48 h-48 rounded-lg shadow-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center overflow-hidden">
                    {playlist.coverImage ? (
                        <Image
                            src={playlist.coverImage}
                            alt={playlist.name}
                            width={192}
                            height={192}
                            className="w-full h-full object-cover"
                        />
                    ) : tracks.length > 0 && tracks[0].album.images[0] ? (
                        <Image
                            src={tracks[0].album.images[0].url}
                            alt={playlist.name}
                            width={192}
                            height={192}
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <Music className="w-20 h-20 text-white/50" />
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium uppercase tracking-wider mb-2">Playlist</p>
                    <h1 className="text-5xl font-bold mb-2 truncate">{playlist.name}</h1>
                    {playlist.description && (
                        <p className="text-[var(--foreground-muted)] mb-2">{playlist.description}</p>
                    )}
                    <p className="text-sm text-[var(--foreground-muted)]">
                        {playlist.tracks.length} songs
                        {hours > 0 && `, ${hours} hr ${minutes} min`}
                        {hours === 0 && minutes > 0 && `, ${minutes} min`}
                    </p>
                </div>
            </header>

            {/* Actions */}
            <div className="flex items-center gap-4 mb-6">
                <button
                    onClick={handlePlayAll}
                    disabled={tracks.length === 0}
                    className="w-14 h-14 rounded-full bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] flex items-center justify-center hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <Play className="w-6 h-6 text-black ml-1" />
                </button>
                <button
                    onClick={handleShufflePlay}
                    disabled={tracks.length === 0}
                    className="p-3 text-[var(--foreground-muted)] hover:text-white transition-colors disabled:opacity-50"
                >
                    <Shuffle className="w-6 h-6" />
                </button>
                {isOwner && (
                    <button className="p-3 text-[var(--foreground-muted)] hover:text-white transition-colors">
                        <MoreHorizontal className="w-6 h-6" />
                    </button>
                )}
            </div>

            {/* Track List */}
            <section>
                {/* Table Header */}
                <div className="grid grid-cols-[16px_4fr_3fr_1fr] gap-4 px-4 py-2 border-b border-[var(--border)] text-xs text-[var(--foreground-muted)] uppercase tracking-wider">
                    <div>#</div>
                    <div>Title</div>
                    <div className="hidden md:block">Album</div>
                    <div className="flex justify-end">
                        <Clock className="w-4 h-4" />
                    </div>
                </div>

                {/* Tracks */}
                {tracks.length > 0 ? (
                    <div className="mt-2 space-y-1">
                        {tracks.map((track, index) => (
                            <div key={track.id} className="relative group">
                                <SongCard
                                    track={track}
                                    index={index}
                                    showIndex={true}
                                    queue={tracks}
                                />
                                {isOwner && (
                                    <button
                                        onClick={() => handleRemoveTrack(track.id)}
                                        className="absolute right-16 top-1/2 -translate-y-1/2 p-2 opacity-0 group-hover:opacity-100 text-[var(--foreground-muted)] hover:text-[var(--error)] transition-all"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12">
                        <Music className="w-12 h-12 text-[var(--foreground-muted)] mx-auto mb-4" />
                        <p className="text-[var(--foreground-muted)]">
                            This playlist is empty. Add some songs to get started.
                        </p>
                    </div>
                )}
            </section>
        </div>
    );
}

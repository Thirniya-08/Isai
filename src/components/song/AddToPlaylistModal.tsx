'use client';

import { useState, useEffect } from 'react';
import { X, Plus, Check, Music } from 'lucide-react';
import { collection, getDocs, doc, updateDoc, arrayUnion, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { SpotifyTrack } from '@/lib/spotify';

interface Playlist {
    id: string;
    name: string;
    tracks: Array<{ trackId: string; name?: string; artists?: string[]; albumArt?: string | null }>;
}

interface AddToPlaylistModalProps {
    isOpen: boolean;
    onClose: () => void;
    track: SpotifyTrack;
}

export function AddToPlaylistModal({ isOpen, onClose, track }: AddToPlaylistModalProps) {
    const { user } = useAuth();
    const [playlists, setPlaylists] = useState<Playlist[]>([]);
    const [loading, setLoading] = useState(true);
    const [addingTo, setAddingTo] = useState<string | null>(null);
    const [addedTo, setAddedTo] = useState<Set<string>>(new Set());

    useEffect(() => {
        const fetchPlaylists = async () => {
            if (!user || !isOpen) return;

            setLoading(true);
            try {
                const playlistsRef = collection(db, 'playlists');
                const q = query(playlistsRef, where('ownerId', '==', user.uid));
                const snapshot = await getDocs(q);

                const userPlaylists: Playlist[] = [];
                snapshot.forEach((doc) => {
                    userPlaylists.push({
                        id: doc.id,
                        ...doc.data() as Omit<Playlist, 'id'>
                    });
                });
                setPlaylists(userPlaylists);

                // Check which playlists already have this track
                const alreadyIn = new Set<string>();
                userPlaylists.forEach(playlist => {
                    if (playlist.tracks?.some(t => t.trackId === track.id)) {
                        alreadyIn.add(playlist.id);
                    }
                });
                setAddedTo(alreadyIn);
            } catch (error) {
                console.error('Error fetching playlists:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchPlaylists();
    }, [user, isOpen, track.id]);

    const handleAddToPlaylist = async (playlistId: string) => {
        if (!user) return;

        setAddingTo(playlistId);
        try {
            const playlistRef = doc(db, 'playlists', playlistId);
            await updateDoc(playlistRef, {
                tracks: arrayUnion({
                    trackId: track.id,
                    addedAt: new Date().toISOString(),
                }),
            });

            setAddedTo(prev => new Set([...prev, playlistId]));
        } catch (error) {
            console.error('Error adding to playlist:', error);
        } finally {
            setAddingTo(null);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/70"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="relative bg-[var(--background-elevated)] rounded-lg shadow-xl max-w-sm w-full mx-4 max-h-[70vh] flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-[var(--border)]">
                    <h2 className="text-lg font-bold">Add to Playlist</h2>
                    <button
                        onClick={onClose}
                        className="p-1 text-[var(--foreground-muted)] hover:text-white"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Track info */}
                <div className="p-4 border-b border-[var(--border)] flex items-center gap-3">
                    {track.album.images[0] ? (
                        <img
                            src={track.album.images[0].url}
                            alt={track.name}
                            className="w-12 h-12 rounded object-cover"
                        />
                    ) : (
                        <div className="w-12 h-12 rounded bg-[var(--background-highlight)] flex items-center justify-center">
                            <Music className="w-6 h-6 text-[var(--foreground-muted)]" />
                        </div>
                    )}
                    <div className="min-w-0">
                        <p className="font-medium truncate">{track.name}</p>
                        <p className="text-sm text-[var(--foreground-muted)] truncate">
                            {track.artists.map(a => a.name).join(', ')}
                        </p>
                    </div>
                </div>

                {/* Playlist list */}
                <div className="flex-1 overflow-y-auto p-2">
                    {loading ? (
                        <div className="p-4 text-center text-[var(--foreground-muted)]">
                            Loading playlists...
                        </div>
                    ) : playlists.length === 0 ? (
                        <div className="p-4 text-center text-[var(--foreground-muted)]">
                            <p>No playlists yet.</p>
                            <p className="text-sm mt-2">Create a playlist in your Library first.</p>
                        </div>
                    ) : (
                        playlists.map(playlist => (
                            <button
                                key={playlist.id}
                                onClick={() => !addedTo.has(playlist.id) && handleAddToPlaylist(playlist.id)}
                                disabled={addingTo === playlist.id || addedTo.has(playlist.id)}
                                className={`w-full flex items-center gap-3 p-3 rounded-md transition-colors ${addedTo.has(playlist.id)
                                    ? 'bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]'
                                    : 'hover:bg-[var(--background-highlight)]'
                                    } disabled:opacity-50`}
                            >
                                <div className="w-10 h-10 rounded bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center flex-shrink-0">
                                    <Music className="w-5 h-5" />
                                </div>
                                <span className="flex-1 text-left font-medium truncate">
                                    {playlist.name}
                                </span>
                                {addedTo.has(playlist.id) ? (
                                    <Check className="w-5 h-5 text-[var(--accent-primary)]" />
                                ) : addingTo === playlist.id ? (
                                    <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                ) : (
                                    <Plus className="w-5 h-5 text-[var(--foreground-muted)]" />
                                )}
                            </button>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}

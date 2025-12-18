'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
    collection,
    query,
    where,
    getDocs,
    addDoc,
    deleteDoc,
    doc,
    serverTimestamp
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Playlist } from '@/types';
import { Library as LibraryIcon, Plus, Music, Trash2, Edit2 } from 'lucide-react';
import Link from 'next/link';

export default function LibraryPage() {
    const { userProfile } = useAuth();

    const [playlists, setPlaylists] = useState<Playlist[]>([]);
    const [loading, setLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newPlaylistName, setNewPlaylistName] = useState('');
    const [newPlaylistDescription, setNewPlaylistDescription] = useState('');
    const [creating, setCreating] = useState(false);

    // Load user's playlists
    useEffect(() => {
        const loadPlaylists = async () => {
            if (!userProfile) {
                setLoading(false);
                return;
            }

            try {
                const q = query(
                    collection(db, 'playlists'),
                    where('ownerId', '==', userProfile.uid)
                );
                const snapshot = await getDocs(q);
                const playlistsData = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                    createdAt: doc.data().createdAt?.toDate() || new Date(),
                    updatedAt: doc.data().updatedAt?.toDate() || new Date(),
                })) as Playlist[];

                setPlaylists(playlistsData);
            } catch (error) {
                console.error('Error loading playlists:', error);
            } finally {
                setLoading(false);
            }
        };

        loadPlaylists();
    }, [userProfile]);

    // Create new playlist
    const handleCreatePlaylist = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!userProfile || !newPlaylistName.trim()) return;

        setCreating(true);
        try {
            const docRef = await addDoc(collection(db, 'playlists'), {
                name: newPlaylistName.trim(),
                description: newPlaylistDescription.trim(),
                coverImage: null,
                ownerId: userProfile.uid,
                tracks: [],
                isPublic: false,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            });

            const newPlaylist: Playlist = {
                id: docRef.id,
                name: newPlaylistName.trim(),
                description: newPlaylistDescription.trim(),
                coverImage: null,
                ownerId: userProfile.uid,
                tracks: [],
                isPublic: false,
                createdAt: new Date(),
                updatedAt: new Date(),
            };

            setPlaylists([newPlaylist, ...playlists]);
            setShowCreateModal(false);
            setNewPlaylistName('');
            setNewPlaylistDescription('');
        } catch (error) {
            console.error('Error creating playlist:', error);
        } finally {
            setCreating(false);
        }
    };

    // Delete playlist
    const handleDeletePlaylist = async (playlistId: string) => {
        if (!confirm('Are you sure you want to delete this playlist?')) return;

        try {
            await deleteDoc(doc(db, 'playlists', playlistId));
            setPlaylists(playlists.filter(p => p.id !== playlistId));
        } catch (error) {
            console.error('Error deleting playlist:', error);
        }
    };

    return (
        <div className="p-6 lg:p-8">
            <header className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                    <LibraryIcon className="w-8 h-8 text-[var(--accent-primary)]" />
                    <h1 className="text-3xl font-bold">Your Library</h1>
                </div>
                <button
                    onClick={() => setShowCreateModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-black font-medium rounded-full transition-colors"
                >
                    <Plus className="w-4 h-4" />
                    Create Playlist
                </button>
            </header>

            {/* Playlists Grid */}
            {loading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="p-4 bg-[var(--background-card)] rounded-lg">
                            <div className="aspect-square rounded skeleton mb-4" />
                            <div className="h-4 rounded skeleton mb-2" />
                            <div className="h-3 rounded skeleton w-2/3" />
                        </div>
                    ))}
                </div>
            ) : playlists.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {playlists.map((playlist) => (
                        <div
                            key={playlist.id}
                            className="group p-4 bg-[var(--background-card)] rounded-lg card-hover relative"
                        >
                            <Link href={`/playlist/${playlist.id}`}>
                                <div className="aspect-square rounded-md bg-gradient-to-br from-purple-600 to-blue-600 mb-4 flex items-center justify-center shadow-lg">
                                    {playlist.coverImage ? (
                                        <img
                                            src={playlist.coverImage}
                                            alt={playlist.name}
                                            className="w-full h-full object-cover rounded-md"
                                        />
                                    ) : (
                                        <Music className="w-12 h-12 text-white/50" />
                                    )}
                                </div>
                                <h3 className="font-bold truncate">{playlist.name}</h3>
                                <p className="text-sm text-[var(--foreground-muted)] truncate">
                                    {playlist.tracks.length} songs
                                </p>
                            </Link>

                            {/* Actions */}
                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                                <button
                                    onClick={(e) => {
                                        e.preventDefault();
                                        handleDeletePlaylist(playlist.id);
                                    }}
                                    className="p-2 bg-black/50 rounded-full hover:bg-[var(--error)]/80 transition-colors"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="text-center py-12">
                    <Music className="w-16 h-16 text-[var(--foreground-muted)] mx-auto mb-4" />
                    <h3 className="text-xl font-bold mb-2">Create your first playlist</h3>
                    <p className="text-[var(--foreground-muted)] mb-6">
                        It's easy, we'll help you.
                    </p>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="px-6 py-3 bg-white text-black font-bold rounded-full hover:scale-105 transition-transform"
                    >
                        Create Playlist
                    </button>
                </div>
            )}

            {/* Create Playlist Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
                    <div className="bg-[var(--background-elevated)] rounded-xl p-6 w-full max-w-md">
                        <h2 className="text-2xl font-bold mb-4">Create Playlist</h2>

                        <form onSubmit={handleCreatePlaylist}>
                            <div className="mb-4">
                                <label className="block text-sm text-[var(--foreground-muted)] mb-2">
                                    Name
                                </label>
                                <input
                                    type="text"
                                    value={newPlaylistName}
                                    onChange={(e) => setNewPlaylistName(e.target.value)}
                                    className="w-full bg-[var(--background-highlight)] border border-[var(--border)] rounded-lg py-3 px-4 text-white placeholder-[var(--foreground-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
                                    placeholder="My Playlist"
                                    required
                                    autoFocus
                                />
                            </div>

                            <div className="mb-6">
                                <label className="block text-sm text-[var(--foreground-muted)] mb-2">
                                    Description (optional)
                                </label>
                                <textarea
                                    value={newPlaylistDescription}
                                    onChange={(e) => setNewPlaylistDescription(e.target.value)}
                                    className="w-full bg-[var(--background-highlight)] border border-[var(--border)] rounded-lg py-3 px-4 text-white placeholder-[var(--foreground-muted)] focus:outline-none focus:border-[var(--accent-primary)] resize-none"
                                    placeholder="Add a description..."
                                    rows={3}
                                />
                            </div>

                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    className="px-4 py-2 text-[var(--foreground-muted)] hover:text-white transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={creating || !newPlaylistName.trim()}
                                    className="px-6 py-2 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-black font-bold rounded-full transition-colors disabled:opacity-50"
                                >
                                    {creating ? 'Creating...' : 'Create'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

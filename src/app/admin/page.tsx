'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { AdminSong, Artist } from '@/types/admin';
import {
    Music,
    Users,
    TrendingUp,
    Clock,
    Activity,
    ArrowUpRight,
    ArrowDownRight,
    X,
    Loader2
} from 'lucide-react';
import Link from 'next/link';

interface DashboardStats {
    totalSongs: number;
    totalArtists: number;
    totalUsers: number;
}

export default function AdminDashboardPage() {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [songs, setSongs] = useState<AdminSong[]>([]);
    const [artists, setArtists] = useState<Artist[]>([]);
    const [recentSongs, setRecentSongs] = useState<AdminSong[]>([]);
    const [loading, setLoading] = useState(true);

    // Modal states
    const [showSongsModal, setShowSongsModal] = useState(false);
    const [showArtistsModal, setShowArtistsModal] = useState(false);

    useEffect(() => {
        const loadDashboardData = async () => {
            try {
                // Get all songs with metadata
                const songsQuery = query(collection(db, 'songs'), orderBy('createdAt', 'desc'));
                const songsSnap = await getDocs(songsQuery);
                const allSongs = songsSnap.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                    createdAt: doc.data().createdAt?.toDate() || new Date(),
                    updatedAt: doc.data().updatedAt?.toDate() || new Date(),
                })) as AdminSong[];
                setSongs(allSongs);
                setRecentSongs(allSongs.slice(0, 5));

                // Get all artists
                const artistsSnap = await getDocs(collection(db, 'artists'));
                const allArtists = artistsSnap.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                    createdAt: doc.data().createdAt?.toDate() || new Date(),
                    updatedAt: doc.data().updatedAt?.toDate() || new Date(),
                })) as Artist[];
                setArtists(allArtists);

                // Get user count
                const usersSnap = await getDocs(collection(db, 'users'));
                const totalUsers = usersSnap.size;

                setStats({
                    totalSongs: allSongs.length,
                    totalArtists: allArtists.length,
                    totalUsers,
                });

            } catch (error) {
                console.error('Error loading dashboard:', error);
            } finally {
                setLoading(false);
            }
        };

        loadDashboardData();
    }, []);

    const statCards = [
        {
            title: 'Total Songs',
            value: stats?.totalSongs || 0,
            icon: Music,
            color: 'from-purple-500 to-pink-500',
            onClick: () => setShowSongsModal(true),
            clickable: true
        },
        {
            title: 'Total Artists',
            value: stats?.totalArtists || 0,
            icon: Users,
            color: 'from-blue-500 to-cyan-500',
            onClick: () => setShowArtistsModal(true),
            clickable: true
        },
        {
            title: 'Total Users',
            value: stats?.totalUsers || 0,
            icon: Users,
            color: 'from-green-500 to-emerald-500',
            onClick: () => { },
            clickable: false,
            href: '/admin/users'
        },
    ];

    // Format duration
    const formatDuration = (seconds: number) => {
        if (!seconds) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    if (loading) {
        return (
            <div className="p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-32 bg-gray-800/50 rounded-xl animate-pulse" />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="p-8">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-white">Dashboard</h1>
                <p className="text-gray-400 mt-1">Welcome back! Here&apos;s what&apos;s happening with your music platform.</p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                {statCards.map((card, index) => (
                    card.href ? (
                        <Link
                            key={index}
                            href={card.href}
                            className="bg-[#1a1a1a] rounded-xl p-6 border border-gray-800 hover:border-purple-500 transition-colors cursor-pointer"
                        >
                            <div className="flex items-start justify-between mb-4">
                                <div className={`p-3 rounded-lg bg-gradient-to-br ${card.color}`}>
                                    <card.icon className="w-5 h-5 text-white" />
                                </div>
                            </div>
                            <p className="text-2xl font-bold text-white mb-1">
                                {card.value.toLocaleString()}
                            </p>
                            <p className="text-gray-400 text-sm">{card.title}</p>
                            <p className="text-xs text-purple-400 mt-2">Click to view details →</p>
                        </Link>
                    ) : (
                        <button
                            key={index}
                            onClick={card.onClick}
                            className="bg-[#1a1a1a] rounded-xl p-6 border border-gray-800 hover:border-purple-500 transition-colors cursor-pointer text-left"
                        >
                            <div className="flex items-start justify-between mb-4">
                                <div className={`p-3 rounded-lg bg-gradient-to-br ${card.color}`}>
                                    <card.icon className="w-5 h-5 text-white" />
                                </div>
                            </div>
                            <p className="text-2xl font-bold text-white mb-1">
                                {card.value.toLocaleString()}
                            </p>
                            <p className="text-gray-400 text-sm">{card.title}</p>
                            <p className="text-xs text-purple-400 mt-2">Click to view details →</p>
                        </button>
                    )
                ))}
            </div>

            {/* Quick Actions & Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {/* Quick Actions */}
                <div className="bg-[#1a1a1a] rounded-xl p-6 border border-gray-800">
                    <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
                    <div className="grid grid-cols-2 gap-4">
                        <Link
                            href="/admin/songs?action=new"
                            className="p-4 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-lg border border-purple-500/30 hover:border-purple-500/50 transition-colors"
                        >
                            <Music className="w-6 h-6 text-purple-400 mb-2" />
                            <p className="font-medium text-white">Add New Song</p>
                            <p className="text-sm text-gray-400">Upload audio & metadata</p>
                        </Link>
                        <Link
                            href="/admin/artists?action=new"
                            className="p-4 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-lg border border-blue-500/30 hover:border-blue-500/50 transition-colors"
                        >
                            <Users className="w-6 h-6 text-blue-400 mb-2" />
                            <p className="font-medium text-white">Add Artist</p>
                            <p className="text-sm text-gray-400">Create artist profile</p>
                        </Link>
                        <Link
                            href="/admin/analytics"
                            className="p-4 bg-gradient-to-br from-green-500/20 to-emerald-500/20 rounded-lg border border-green-500/30 hover:border-green-500/50 transition-colors"
                        >
                            <TrendingUp className="w-6 h-6 text-green-400 mb-2" />
                            <p className="font-medium text-white">View Analytics</p>
                            <p className="text-sm text-gray-400">User & play stats</p>
                        </Link>
                        <Link
                            href="/admin/recommendations"
                            className="p-4 bg-gradient-to-br from-orange-500/20 to-yellow-500/20 rounded-lg border border-orange-500/30 hover:border-orange-500/50 transition-colors"
                        >
                            <Activity className="w-6 h-6 text-orange-400 mb-2" />
                            <p className="font-medium text-white">Recommendations</p>
                            <p className="text-sm text-gray-400">Tune algorithm</p>
                        </Link>
                    </div>
                </div>

                {/* Recent Songs */}
                <div className="bg-[#1a1a1a] rounded-xl p-6 border border-gray-800">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-white">Recent Songs</h2>
                        <Link href="/admin/songs" className="text-sm text-purple-400 hover:text-purple-300">
                            View all →
                        </Link>
                    </div>
                    {recentSongs.length > 0 ? (
                        <div className="space-y-3">
                            {recentSongs.map((song) => (
                                <div key={song.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800/50 transition-colors">
                                    <div className="w-10 h-10 rounded bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center overflow-hidden">
                                        {song.artworkUrl ? (
                                            <img src={song.artworkUrl} alt={song.title} className="w-full h-full object-cover" />
                                        ) : (
                                            <Music className="w-5 h-5 text-white" />
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-white font-medium truncate">{song.title || 'Untitled'}</p>
                                        <p className="text-sm text-gray-400 truncate">{song.artistName || 'Unknown Artist'}</p>
                                    </div>
                                    <span className="text-xs text-gray-500">
                                        {formatDuration(song.duration)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-gray-400">
                            <Music className="w-12 h-12 mx-auto mb-3 opacity-50" />
                            <p>No songs yet</p>
                            <Link href="/admin/songs?action=new" className="text-purple-400 hover:text-purple-300 text-sm">
                                Add your first song →
                            </Link>
                        </div>
                    )}
                </div>
            </div>

            {/* Songs Modal */}
            {showSongsModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/70" onClick={() => setShowSongsModal(false)} />
                    <div className="relative bg-[#1a1a1a] rounded-xl shadow-xl max-w-4xl w-full mx-4 max-h-[80vh] overflow-hidden">
                        <div className="sticky top-0 bg-[#1a1a1a] border-b border-gray-800 p-4 flex items-center justify-between">
                            <h2 className="text-xl font-bold text-white">All Songs ({songs.length})</h2>
                            <button onClick={() => setShowSongsModal(false)} className="p-2 text-gray-400 hover:text-white">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="overflow-y-auto max-h-[calc(80vh-60px)]">
                            <table className="w-full">
                                <thead className="sticky top-0 bg-[#1a1a1a]">
                                    <tr className="border-b border-gray-800">
                                        <th className="text-left p-4 text-gray-400 font-medium">Song</th>
                                        <th className="text-left p-4 text-gray-400 font-medium hidden md:table-cell">Singer</th>
                                        <th className="text-left p-4 text-gray-400 font-medium hidden lg:table-cell">Genre</th>
                                        <th className="text-left p-4 text-gray-400 font-medium hidden lg:table-cell">Lyricist</th>
                                        <th className="text-left p-4 text-gray-400 font-medium">Duration</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {songs.map((song) => (
                                        <tr key={song.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                                            <td className="p-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center overflow-hidden flex-shrink-0">
                                                        {song.artworkUrl ? (
                                                            <img src={song.artworkUrl} alt={song.title} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <Music className="w-5 h-5 text-white" />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-medium text-white truncate">{song.title}</p>
                                                        {song.description && (
                                                            <p className="text-xs text-gray-500 truncate">{song.description}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-4 text-gray-300 hidden md:table-cell">{song.artistName}</td>
                                            <td className="p-4 text-gray-400 hidden lg:table-cell">
                                                {song.genreNames?.join(', ') || '-'}
                                            </td>
                                            <td className="p-4 text-gray-400 hidden lg:table-cell">{song.lyricist || '-'}</td>
                                            <td className="p-4 text-gray-400">{formatDuration(song.duration)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {songs.length === 0 && (
                                <div className="text-center py-12 text-gray-400">
                                    <Music className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                    <p>No songs uploaded yet</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Artists Modal */}
            {showArtistsModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/70" onClick={() => setShowArtistsModal(false)} />
                    <div className="relative bg-[#1a1a1a] rounded-xl shadow-xl max-w-4xl w-full mx-4 max-h-[80vh] overflow-hidden">
                        <div className="sticky top-0 bg-[#1a1a1a] border-b border-gray-800 p-4 flex items-center justify-between">
                            <h2 className="text-xl font-bold text-white">All Artists ({artists.length})</h2>
                            <button onClick={() => setShowArtistsModal(false)} className="p-2 text-gray-400 hover:text-white">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="overflow-y-auto max-h-[calc(80vh-60px)] p-4">
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                {artists.map((artist) => (
                                    <div key={artist.id} className="bg-gray-800/50 rounded-xl p-4 text-center">
                                        <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-purple-500 to-pink-500 overflow-hidden mb-3">
                                            {artist.imageUrl ? (
                                                <img src={artist.imageUrl} alt={artist.name} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center">
                                                    <Users className="w-8 h-8 text-white/50" />
                                                </div>
                                            )}
                                        </div>
                                        <p className="font-semibold text-white">{artist.name}</p>
                                        <p className="text-sm text-gray-400">{artist.genres?.join(', ') || 'No genres'}</p>
                                        <p className="text-xs text-gray-500 mt-1">{artist.songCount || 0} songs</p>
                                    </div>
                                ))}
                            </div>
                            {artists.length === 0 && (
                                <div className="text-center py-12 text-gray-400">
                                    <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                    <p>No artists added yet</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

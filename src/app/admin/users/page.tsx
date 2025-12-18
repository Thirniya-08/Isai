'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, doc, getDoc, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
    Users,
    Search,
    Mail,
    Music,
    Heart,
    ListMusic,
    Clock,
    ChevronDown,
    ChevronUp,
    Play,
    Loader2
} from 'lucide-react';

interface UserData {
    uid: string;
    email: string;
    displayName: string;
    photoURL: string | null;
    createdAt: Date;
    spotifyConnected: boolean;
    onboardingComplete: boolean;
}

interface UserActivity {
    recentlyPlayed: Array<{ trackId: string; trackName: string; artistName: string; playedAt: Date }>;
    likedSongs: Array<{ trackId: string; trackName: string; artistName: string }>;
    playlists: Array<{ id: string; name: string; trackCount: number }>;
    playHistory: Array<{ trackId: string; trackName: string; playCount: number }>;
}

export default function UsersManagementPage() {
    const [users, setUsers] = useState<UserData[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [expandedUser, setExpandedUser] = useState<string | null>(null);
    const [userActivities, setUserActivities] = useState<Record<string, UserActivity>>({});
    const [loadingActivity, setLoadingActivity] = useState<string | null>(null);

    // Load all users
    useEffect(() => {
        const loadUsers = async () => {
            try {
                const usersQuery = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
                const usersSnap = await getDocs(usersQuery);

                const usersData = usersSnap.docs.map(doc => ({
                    uid: doc.id,
                    email: doc.data().email || 'No email',
                    displayName: doc.data().displayName || 'Anonymous',
                    photoURL: doc.data().photoURL || null,
                    createdAt: doc.data().createdAt?.toDate() || new Date(),
                    spotifyConnected: doc.data().spotifyConnected || false,
                    onboardingComplete: doc.data().onboardingComplete || false,
                })) as UserData[];

                setUsers(usersData);
            } catch (error) {
                console.error('Error loading users:', error);
            } finally {
                setLoading(false);
            }
        };

        loadUsers();
    }, []);

    // Load user activity when expanded
    const loadUserActivity = async (userId: string) => {
        if (userActivities[userId]) return; // Already loaded

        setLoadingActivity(userId);
        try {
            // Load listening history
            let recentlyPlayed: UserActivity['recentlyPlayed'] = [];
            try {
                const historyQuery = query(
                    collection(db, 'users', userId, 'history'),
                    orderBy('playedAt', 'desc'),
                    limit(20)
                );
                const historySnap = await getDocs(historyQuery);
                recentlyPlayed = historySnap.docs.map(doc => ({
                    trackId: doc.data().trackId,
                    trackName: doc.data().trackName || 'Unknown',
                    artistName: doc.data().artistName || 'Unknown Artist',
                    playedAt: doc.data().playedAt?.toDate() || new Date(),
                }));
            } catch (e) {
                console.log('No history for user', userId);
            }

            // Load liked songs
            let likedSongs: UserActivity['likedSongs'] = [];
            try {
                const likedQuery = query(
                    collection(db, 'users', userId, 'likedTracks'),
                    limit(50)
                );
                const likedSnap = await getDocs(likedQuery);
                likedSongs = likedSnap.docs.map(doc => ({
                    trackId: doc.id,
                    trackName: doc.data().trackName || doc.data().name || 'Unknown',
                    artistName: doc.data().artistName || 'Unknown Artist',
                }));
            } catch (e) {
                console.log('No liked songs for user', userId);
            }

            // Load user playlists
            let playlists: UserActivity['playlists'] = [];
            try {
                const playlistsQuery = query(collection(db, 'playlists'));
                const playlistsSnap = await getDocs(playlistsQuery);
                playlists = playlistsSnap.docs
                    .filter(doc => doc.data().ownerId === userId)
                    .map(doc => ({
                        id: doc.id,
                        name: doc.data().name || 'Untitled',
                        trackCount: doc.data().tracks?.length || 0,
                    }));
            } catch (e) {
                console.log('No playlists for user', userId);
            }

            // Load play history (aggregated counts)
            let playHistory: UserActivity['playHistory'] = [];
            try {
                const interactionsQuery = query(
                    collection(db, 'users', userId, 'interactions'),
                    orderBy('plays', 'desc'),
                    limit(20)
                );
                const interactionsSnap = await getDocs(interactionsQuery);
                playHistory = interactionsSnap.docs.map(doc => ({
                    trackId: doc.id,
                    trackName: doc.data().trackName || 'Unknown',
                    playCount: doc.data().plays || 0,
                }));
            } catch (e) {
                console.log('No play history for user', userId);
            }

            setUserActivities(prev => ({
                ...prev,
                [userId]: { recentlyPlayed, likedSongs, playlists, playHistory }
            }));
        } catch (error) {
            console.error('Error loading user activity:', error);
        } finally {
            setLoadingActivity(null);
        }
    };

    // Toggle user expansion
    const toggleUser = (userId: string) => {
        if (expandedUser === userId) {
            setExpandedUser(null);
        } else {
            setExpandedUser(userId);
            loadUserActivity(userId);
        }
    };

    // Filter users
    const filteredUsers = users.filter(user =>
        user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.displayName.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Format date
    const formatDate = (date: Date) => {
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    if (loading) {
        return (
            <div className="p-8 flex items-center justify-center h-[50vh]">
                <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="p-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Users</h1>
                    <p className="text-gray-400 mt-1">
                        View user activity and engagement details
                    </p>
                </div>
                <div className="bg-purple-500/20 text-purple-400 px-4 py-2 rounded-lg">
                    {users.length} total users
                </div>
            </div>

            {/* Search */}
            <div className="relative max-w-md mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by email or name..."
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-lg py-2 pl-10 pr-4 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                />
            </div>

            {/* Users List */}
            <div className="space-y-4">
                {filteredUsers.length > 0 ? (
                    filteredUsers.map((user) => (
                        <div
                            key={user.uid}
                            className="bg-[#1a1a1a] rounded-xl border border-gray-800 overflow-hidden"
                        >
                            {/* User Header */}
                            <button
                                onClick={() => toggleUser(user.uid)}
                                className="w-full flex items-center justify-between p-4 hover:bg-gray-800/50 transition-colors"
                            >
                                <div className="flex items-center gap-4">
                                    {/* Avatar */}
                                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center overflow-hidden">
                                        {user.photoURL ? (
                                            <img src={user.photoURL} alt={user.displayName} className="w-full h-full object-cover" />
                                        ) : (
                                            <span className="text-white text-lg font-bold">
                                                {user.displayName?.[0] || user.email?.[0] || '?'}
                                            </span>
                                        )}
                                    </div>

                                    {/* User Info */}
                                    <div className="text-left">
                                        <h3 className="font-semibold text-white">{user.displayName}</h3>
                                        <div className="flex items-center gap-2 text-sm text-gray-400">
                                            <Mail className="w-3 h-3" />
                                            <span>{user.email}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4">
                                    {/* Status badges */}
                                    {user.spotifyConnected && (
                                        <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded">
                                            Spotify
                                        </span>
                                    )}
                                    <span className="text-sm text-gray-500">
                                        Joined {formatDate(user.createdAt)}
                                    </span>
                                    {expandedUser === user.uid ? (
                                        <ChevronUp className="w-5 h-5 text-gray-400" />
                                    ) : (
                                        <ChevronDown className="w-5 h-5 text-gray-400" />
                                    )}
                                </div>
                            </button>

                            {/* Expanded Activity Section */}
                            {expandedUser === user.uid && (
                                <div className="border-t border-gray-800 p-4">
                                    {loadingActivity === user.uid ? (
                                        <div className="flex items-center justify-center py-8">
                                            <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
                                        </div>
                                    ) : userActivities[user.uid] ? (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            {/* Recently Played */}
                                            <div>
                                                <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-3">
                                                    <Clock className="w-4 h-4 text-blue-400" />
                                                    Recently Played
                                                </h4>
                                                {userActivities[user.uid].recentlyPlayed.length > 0 ? (
                                                    <div className="space-y-2 max-h-48 overflow-y-auto">
                                                        {userActivities[user.uid].recentlyPlayed.slice(0, 10).map((track, idx) => (
                                                            <div key={idx} className="flex items-center gap-2 text-sm p-2 rounded bg-gray-800/50">
                                                                <Music className="w-3 h-3 text-gray-500 flex-shrink-0" />
                                                                <span className="text-white truncate">{track.trackName}</span>
                                                                <span className="text-gray-500">-</span>
                                                                <span className="text-gray-400 truncate">{track.artistName}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <p className="text-gray-500 text-sm">No listening history</p>
                                                )}
                                            </div>

                                            {/* Liked Songs */}
                                            <div>
                                                <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-3">
                                                    <Heart className="w-4 h-4 text-pink-400" />
                                                    Liked Songs ({userActivities[user.uid].likedSongs.length})
                                                </h4>
                                                {userActivities[user.uid].likedSongs.length > 0 ? (
                                                    <div className="space-y-2 max-h-48 overflow-y-auto">
                                                        {userActivities[user.uid].likedSongs.slice(0, 10).map((track, idx) => (
                                                            <div key={idx} className="flex items-center gap-2 text-sm p-2 rounded bg-gray-800/50">
                                                                <Heart className="w-3 h-3 text-pink-400 flex-shrink-0" />
                                                                <span className="text-white truncate">{track.trackName}</span>
                                                                <span className="text-gray-500">-</span>
                                                                <span className="text-gray-400 truncate">{track.artistName}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <p className="text-gray-500 text-sm">No liked songs</p>
                                                )}
                                            </div>

                                            {/* Playlists */}
                                            <div>
                                                <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-3">
                                                    <ListMusic className="w-4 h-4 text-green-400" />
                                                    Playlists ({userActivities[user.uid].playlists.length})
                                                </h4>
                                                {userActivities[user.uid].playlists.length > 0 ? (
                                                    <div className="space-y-2 max-h-48 overflow-y-auto">
                                                        {userActivities[user.uid].playlists.map((playlist) => (
                                                            <div key={playlist.id} className="flex items-center justify-between text-sm p-2 rounded bg-gray-800/50">
                                                                <div className="flex items-center gap-2">
                                                                    <ListMusic className="w-3 h-3 text-green-400 flex-shrink-0" />
                                                                    <span className="text-white">{playlist.name}</span>
                                                                </div>
                                                                <span className="text-gray-500">{playlist.trackCount} songs</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <p className="text-gray-500 text-sm">No playlists</p>
                                                )}
                                            </div>

                                            {/* Play Counts */}
                                            <div>
                                                <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-3">
                                                    <Play className="w-4 h-4 text-orange-400" />
                                                    Top Played Songs
                                                </h4>
                                                {userActivities[user.uid].playHistory.length > 0 ? (
                                                    <div className="space-y-2 max-h-48 overflow-y-auto">
                                                        {userActivities[user.uid].playHistory.slice(0, 10).map((track, idx) => (
                                                            <div key={idx} className="flex items-center justify-between text-sm p-2 rounded bg-gray-800/50">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="text-gray-500 w-4">{idx + 1}.</span>
                                                                    <span className="text-white truncate">{track.trackName}</span>
                                                                </div>
                                                                <span className="text-orange-400 font-medium">{track.playCount}x</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <p className="text-gray-500 text-sm">No play data</p>
                                                )}
                                            </div>
                                        </div>
                                    ) : (
                                        <p className="text-gray-500 text-center py-4">Failed to load activity</p>
                                    )}
                                </div>
                            )}
                        </div>
                    ))
                ) : (
                    <div className="text-center py-12 text-gray-400">
                        <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p>No users found</p>
                    </div>
                )}
            </div>
        </div>
    );
}

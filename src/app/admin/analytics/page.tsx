'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, limit, doc, getDoc, where, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
    BarChart3,
    Users,
    Clock,
    TrendingUp,
    Loader2,
    Music,
    Calendar
} from 'lucide-react';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar,
    Legend
} from 'recharts';

interface AnalyticsData {
    dailyActiveUsers: Array<{ date: string; users: number; newUsers: number }>;
    genreDistribution: Array<{ name: string; value: number; color: string }>;
    topUsers: Array<{ id: string; name: string; email: string; songsPlayed: number; joinDate: string }>;
    overview: {
        totalUsers: number;
        todayUsers: number;
        totalSongs: number;
        totalArtists: number;
    };
}

const COLORS = ['#8B5CF6', '#EC4899', '#3B82F6', '#22C55E', '#F59E0B', '#EF4444', '#14B8A6', '#6366F1'];

export default function AnalyticsPage() {
    const [data, setData] = useState<AnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('7d');

    useEffect(() => {
        const loadAnalytics = async () => {
            setLoading(true);
            try {
                // Get all users with creation dates
                const usersSnap = await getDocs(collection(db, 'users'));
                const totalUsers = usersSnap.size;

                // Process users by join date
                const usersByDate: Record<string, { users: number; newUsers: number }> = {};
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                // Initialize dates from Dec 17
                const startDate = new Date('2024-12-17');
                const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90;

                for (let i = 0; i < days; i++) {
                    const date = new Date(today);
                    date.setDate(date.getDate() - (days - 1 - i));
                    const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                    usersByDate[dateStr] = { users: 0, newUsers: 0 };
                }

                // Count users by join date (new users)
                let todayUsers = 0;
                usersSnap.docs.forEach(doc => {
                    const userData = doc.data();
                    const createdAt = userData.createdAt?.toDate() || new Date();
                    const dateStr = createdAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

                    // Check if user joined today
                    const userDate = new Date(createdAt);
                    userDate.setHours(0, 0, 0, 0);
                    if (userDate.getTime() === today.getTime()) {
                        todayUsers++;
                    }

                    if (usersByDate[dateStr]) {
                        usersByDate[dateStr].newUsers++;
                    }
                });

                // Calculate cumulative active users per day
                let cumulativeUsers = 0;
                const dailyActiveUsers = Object.entries(usersByDate).map(([date, counts]) => {
                    cumulativeUsers += counts.newUsers;
                    return {
                        date,
                        users: cumulativeUsers,
                        newUsers: counts.newUsers
                    };
                });

                // Get song and artist counts
                const songsSnap = await getDocs(collection(db, 'songs'));
                const totalSongs = songsSnap.size;

                const artistsSnap = await getDocs(collection(db, 'artists'));
                const totalArtists = artistsSnap.size;

                // Calculate genre distribution from songs
                const genreCounts: Record<string, number> = {};
                songsSnap.docs.forEach(doc => {
                    const song = doc.data();
                    const genres = song.genreNames || [];
                    genres.forEach((genre: string) => {
                        genreCounts[genre] = (genreCounts[genre] || 0) + 1;
                    });
                });

                // Convert to chart data
                const totalGenreSongs = Object.values(genreCounts).reduce((sum, count) => sum + count, 0);
                const genreDistribution = Object.entries(genreCounts)
                    .map(([name, count], index) => ({
                        name,
                        value: totalGenreSongs > 0 ? Math.round((count / totalGenreSongs) * 100) : 0,
                        color: COLORS[index % COLORS.length]
                    }))
                    .sort((a, b) => b.value - a.value)
                    .slice(0, 8);

                // If no genres, show placeholder
                if (genreDistribution.length === 0) {
                    genreDistribution.push({ name: 'No data', value: 100, color: '#666' });
                }

                // Get top users by activity (based on history)
                const topUsers: AnalyticsData['topUsers'] = [];
                for (const userDoc of usersSnap.docs.slice(0, 10)) {
                    const userData = userDoc.data();
                    let songsPlayed = 0;

                    // Try to get user's history count
                    try {
                        const historySnap = await getDocs(collection(db, 'users', userDoc.id, 'history'));
                        songsPlayed = historySnap.size;
                    } catch (e) {
                        // No history
                    }

                    topUsers.push({
                        id: userDoc.id,
                        name: userData.displayName || 'Anonymous',
                        email: userData.email || 'No email',
                        songsPlayed,
                        joinDate: userData.createdAt?.toDate()?.toLocaleDateString() || 'Unknown'
                    });
                }

                // Sort by songs played
                topUsers.sort((a, b) => b.songsPlayed - a.songsPlayed);

                setData({
                    dailyActiveUsers,
                    genreDistribution,
                    topUsers,
                    overview: {
                        totalUsers,
                        todayUsers,
                        totalSongs,
                        totalArtists,
                    },
                });

            } catch (error) {
                console.error('Error loading analytics:', error);
            } finally {
                setLoading(false);
            }
        };

        loadAnalytics();
    }, [timeRange]);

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
                    <h1 className="text-3xl font-bold text-white">Analytics</h1>
                    <p className="text-gray-400 mt-1">User behavior and platform metrics (Starting Dec 17, 2024)</p>
                </div>
                <div className="flex items-center gap-2">
                    {(['7d', '30d', '90d'] as const).map(range => (
                        <button
                            key={range}
                            onClick={() => setTimeRange(range)}
                            className={`px-4 py-2 rounded-lg transition-colors ${timeRange === range
                                    ? 'bg-purple-500 text-white'
                                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                                }`}
                        >
                            {range === '7d' ? '7 Days' : range === '30d' ? '30 Days' : '90 Days'}
                        </button>
                    ))}
                </div>
            </div>

            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <div className="bg-[#1a1a1a] rounded-xl p-6 border border-gray-800">
                    <div className="flex items-center gap-3 mb-2">
                        <Users className="w-5 h-5 text-purple-400" />
                        <span className="text-gray-400">Total Users</span>
                    </div>
                    <p className="text-3xl font-bold text-white">{data?.overview.totalUsers.toLocaleString()}</p>
                </div>
                <div className="bg-[#1a1a1a] rounded-xl p-6 border border-gray-800">
                    <div className="flex items-center gap-3 mb-2">
                        <TrendingUp className="w-5 h-5 text-green-400" />
                        <span className="text-gray-400">New Today</span>
                    </div>
                    <p className="text-3xl font-bold text-white">{data?.overview.todayUsers.toLocaleString()}</p>
                </div>
                <div className="bg-[#1a1a1a] rounded-xl p-6 border border-gray-800">
                    <div className="flex items-center gap-3 mb-2">
                        <Music className="w-5 h-5 text-blue-400" />
                        <span className="text-gray-400">Total Songs</span>
                    </div>
                    <p className="text-3xl font-bold text-white">{data?.overview.totalSongs.toLocaleString()}</p>
                </div>
                <div className="bg-[#1a1a1a] rounded-xl p-6 border border-gray-800">
                    <div className="flex items-center gap-3 mb-2">
                        <Users className="w-5 h-5 text-orange-400" />
                        <span className="text-gray-400">Total Artists</span>
                    </div>
                    <p className="text-3xl font-bold text-white">{data?.overview.totalArtists.toLocaleString()}</p>
                </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                {/* User Growth Chart */}
                <div className="lg:col-span-2 bg-[#1a1a1a] rounded-xl p-6 border border-gray-800">
                    <h2 className="text-lg font-semibold text-white mb-4">User Growth & New Registrations</h2>
                    <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data?.dailyActiveUsers}>
                                <defs>
                                    <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="colorNew" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#22C55E" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#22C55E" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                <XAxis dataKey="date" stroke="#666" fontSize={12} />
                                <YAxis stroke="#666" fontSize={12} />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: '#1a1a1a',
                                        border: '1px solid #333',
                                        borderRadius: '8px'
                                    }}
                                />
                                <Legend />
                                <Area
                                    type="monotone"
                                    dataKey="users"
                                    stroke="#8B5CF6"
                                    fillOpacity={1}
                                    fill="url(#colorUsers)"
                                    name="Total Users"
                                />
                                <Area
                                    type="monotone"
                                    dataKey="newUsers"
                                    stroke="#22C55E"
                                    fillOpacity={1}
                                    fill="url(#colorNew)"
                                    name="New Users"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Genre Distribution */}
                <div className="bg-[#1a1a1a] rounded-xl p-6 border border-gray-800">
                    <h2 className="text-lg font-semibold text-white mb-4">Genre Distribution</h2>
                    <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={data?.genreDistribution}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={90}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {data?.genreDistribution.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: '#1a1a1a',
                                        border: '1px solid #333',
                                        borderRadius: '8px'
                                    }}
                                    formatter={(value: number) => [`${value}%`, 'Share']}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="flex flex-wrap gap-3 justify-center mt-4">
                        {data?.genreDistribution.map((genre, index) => (
                            <div key={index} className="flex items-center gap-2 text-sm">
                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: genre.color }} />
                                <span className="text-gray-400">{genre.name}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Top Users Table */}
            <div className="bg-[#1a1a1a] rounded-xl p-6 border border-gray-800">
                <h2 className="text-lg font-semibold text-white mb-4">User Activity Overview</h2>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-gray-800">
                                <th className="text-left p-3 text-gray-400 font-medium">#</th>
                                <th className="text-left p-3 text-gray-400 font-medium">User</th>
                                <th className="text-left p-3 text-gray-400 font-medium">Songs Played</th>
                                <th className="text-left p-3 text-gray-400 font-medium">Join Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data?.topUsers.map((user, index) => (
                                <tr key={user.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                                    <td className="p-3 text-gray-500">{index + 1}</td>
                                    <td className="p-3">
                                        <div>
                                            <p className="text-white font-medium">{user.name}</p>
                                            <p className="text-sm text-gray-500">{user.email}</p>
                                        </div>
                                    </td>
                                    <td className="p-3 text-gray-300">{user.songsPlayed.toLocaleString()}</td>
                                    <td className="p-3 text-gray-400">{user.joinDate}</td>
                                </tr>
                            ))}
                            {(!data?.topUsers || data.topUsers.length === 0) && (
                                <tr>
                                    <td colSpan={4} className="p-8 text-center text-gray-400">
                                        No user data available
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

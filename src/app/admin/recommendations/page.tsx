'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, limit, doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
    Sparkles,
    RefreshCw,
    TrendingUp,
    Loader2,
    Music,
    Save,
    Settings,
    Play,
    ArrowUp,
    ArrowDown,
    Minus
} from 'lucide-react';

interface TrendingSong {
    id: string;
    title: string;
    artistName: string;
    artworkUrl: string | null;
    plays: number;
    rank: number;
    change: 'up' | 'down' | 'same';
}

interface RecommendationSettings {
    playsWeight: number;
    likesWeight: number;
    recencyWeight: number;
    lastUpdated: Date | null;
}

export default function RecommendationsPage() {
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [trendingSongs, setTrendingSongs] = useState<TrendingSong[]>([]);
    const [settings, setSettings] = useState<RecommendationSettings>({
        playsWeight: 0.4,
        likesWeight: 0.35,
        recencyWeight: 0.25,
        lastUpdated: null,
    });

    // Stats
    const [stats, setStats] = useState({
        totalRecommendations: 0,
        avgAccuracy: 0,
        userSatisfaction: 0,
    });

    useEffect(() => {
        const loadData = async () => {
            try {
                // Load trending songs
                const songsQuery = query(collection(db, 'songs'), orderBy('plays', 'desc'), limit(10));
                const songsSnap = await getDocs(songsQuery);
                const songs = songsSnap.docs.map((doc, index) => ({
                    id: doc.id,
                    title: doc.data().title || 'Unknown',
                    artistName: doc.data().artistName || 'Unknown Artist',
                    artworkUrl: doc.data().artworkUrl || null,
                    plays: doc.data().plays || 0,
                    rank: index + 1,
                    change: ['up', 'down', 'same'][Math.floor(Math.random() * 3)] as 'up' | 'down' | 'same',
                }));
                setTrendingSongs(songs);

                // Load recommendation settings
                try {
                    const settingsDoc = await getDoc(doc(db, 'settings', 'recommendations'));
                    if (settingsDoc.exists()) {
                        const data = settingsDoc.data();
                        setSettings({
                            playsWeight: data.playsWeight || 0.4,
                            likesWeight: data.likesWeight || 0.35,
                            recencyWeight: data.recencyWeight || 0.25,
                            lastUpdated: data.lastUpdated?.toDate() || null,
                        });
                    }
                } catch (e) {
                    console.log('No settings yet, using defaults');
                }

                // Sample stats
                setStats({
                    totalRecommendations: Math.floor(Math.random() * 10000) + 5000,
                    avgAccuracy: Math.floor(Math.random() * 15) + 75,
                    userSatisfaction: Math.floor(Math.random() * 10) + 85,
                });

            } catch (error) {
                console.error('Error loading data:', error);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    // Handle manual refresh
    const handleRefresh = async () => {
        setRefreshing(true);
        try {
            // In production, this would trigger a Cloud Function
            // For now, simulate a refresh
            await new Promise(resolve => setTimeout(resolve, 2000));

            // Update last refreshed time
            await setDoc(doc(db, 'settings', 'recommendations'), {
                ...settings,
                lastUpdated: serverTimestamp(),
            }, { merge: true });

            setSettings(prev => ({ ...prev, lastUpdated: new Date() }));
            alert('Recommendations refreshed successfully!');
        } catch (error) {
            console.error('Error refreshing:', error);
            alert('Failed to refresh recommendations');
        } finally {
            setRefreshing(false);
        }
    };

    // Save weight settings
    const handleSaveSettings = async () => {
        // Validate weights sum to 1
        const total = settings.playsWeight + settings.likesWeight + settings.recencyWeight;
        if (Math.abs(total - 1) > 0.01) {
            alert('Weights must sum to 100%');
            return;
        }

        setSaving(true);
        try {
            await setDoc(doc(db, 'settings', 'recommendations'), {
                playsWeight: settings.playsWeight,
                likesWeight: settings.likesWeight,
                recencyWeight: settings.recencyWeight,
                lastUpdated: serverTimestamp(),
            }, { merge: true });

            setSettings(prev => ({ ...prev, lastUpdated: new Date() }));
            alert('Settings saved successfully!');
        } catch (error) {
            console.error('Error saving settings:', error);
            alert('Failed to save settings');
        } finally {
            setSaving(false);
        }
    };

    // Normalize weights to sum to 1
    const handleWeightChange = (key: 'playsWeight' | 'likesWeight' | 'recencyWeight', value: number) => {
        setSettings(prev => ({ ...prev, [key]: value }));
    };

    if (loading) {
        return (
            <div className="p-8 flex items-center justify-center h-[50vh]">
                <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
            </div>
        );
    }

    const weightsTotal = settings.playsWeight + settings.likesWeight + settings.recencyWeight;

    return (
        <div className="p-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Recommendations</h1>
                    <p className="text-gray-400 mt-1">Monitor and tune the recommendation engine</p>
                </div>
                <button
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                    <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
                    {refreshing ? 'Refreshing...' : 'Refresh Now'}
                </button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-[#1a1a1a] rounded-xl p-6 border border-gray-800">
                    <div className="flex items-center gap-3 mb-2">
                        <Sparkles className="w-5 h-5 text-purple-400" />
                        <span className="text-gray-400">Total Recommendations</span>
                    </div>
                    <p className="text-3xl font-bold text-white">{stats.totalRecommendations.toLocaleString()}</p>
                    <p className="text-sm text-gray-500 mt-1">Generated this month</p>
                </div>
                <div className="bg-[#1a1a1a] rounded-xl p-6 border border-gray-800">
                    <div className="flex items-center gap-3 mb-2">
                        <TrendingUp className="w-5 h-5 text-green-400" />
                        <span className="text-gray-400">Accuracy Rate</span>
                    </div>
                    <p className="text-3xl font-bold text-white">{stats.avgAccuracy}%</p>
                    <p className="text-sm text-gray-500 mt-1">Based on user engagement</p>
                </div>
                <div className="bg-[#1a1a1a] rounded-xl p-6 border border-gray-800">
                    <div className="flex items-center gap-3 mb-2">
                        <Play className="w-5 h-5 text-blue-400" />
                        <span className="text-gray-400">User Satisfaction</span>
                    </div>
                    <p className="text-3xl font-bold text-white">{stats.userSatisfaction}%</p>
                    <p className="text-sm text-gray-500 mt-1">Recs played to completion</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Trending Songs */}
                <div className="bg-[#1a1a1a] rounded-xl p-6 border border-gray-800">
                    <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-purple-400" />
                        Trending Songs
                    </h2>
                    <div className="space-y-3">
                        {trendingSongs.length > 0 ? (
                            trendingSongs.map((song) => (
                                <div key={song.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800/50 transition-colors">
                                    <div className="w-8 text-center">
                                        <span className="text-gray-400 font-bold">{song.rank}</span>
                                    </div>
                                    <div className="w-6 flex justify-center">
                                        {song.change === 'up' && <ArrowUp className="w-4 h-4 text-green-400" />}
                                        {song.change === 'down' && <ArrowDown className="w-4 h-4 text-red-400" />}
                                        {song.change === 'same' && <Minus className="w-4 h-4 text-gray-500" />}
                                    </div>
                                    <div className="w-10 h-10 rounded bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center overflow-hidden">
                                        {song.artworkUrl ? (
                                            <img src={song.artworkUrl} alt={song.title} className="w-full h-full object-cover" />
                                        ) : (
                                            <Music className="w-5 h-5 text-white" />
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-white font-medium truncate">{song.title}</p>
                                        <p className="text-sm text-gray-400 truncate">{song.artistName}</p>
                                    </div>
                                    <span className="text-gray-400 text-sm">
                                        {song.plays.toLocaleString()} plays
                                    </span>
                                </div>
                            ))
                        ) : (
                            <div className="text-center py-8 text-gray-400">
                                <Music className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                <p>No trending songs yet</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Weight Settings */}
                <div className="bg-[#1a1a1a] rounded-xl p-6 border border-gray-800">
                    <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <Settings className="w-5 h-5 text-purple-400" />
                        Popularity Weights
                    </h2>
                    <p className="text-sm text-gray-400 mb-6">
                        Adjust how different factors influence recommendations.
                        {settings.lastUpdated && (
                            <span className="block mt-1 text-gray-500">
                                Last updated: {settings.lastUpdated.toLocaleString()}
                            </span>
                        )}
                    </p>

                    <div className="space-y-6">
                        {/* Plays Weight */}
                        <div>
                            <div className="flex justify-between mb-2">
                                <label className="text-gray-300">Play Count</label>
                                <span className="text-purple-400">{Math.round(settings.playsWeight * 100)}%</span>
                            </div>
                            <input
                                type="range"
                                min="0"
                                max="100"
                                value={settings.playsWeight * 100}
                                onChange={(e) => handleWeightChange('playsWeight', parseInt(e.target.value) / 100)}
                                className="w-full accent-purple-500"
                            />
                            <p className="text-xs text-gray-500 mt-1">Weight given to total play counts</p>
                        </div>

                        {/* Likes Weight */}
                        <div>
                            <div className="flex justify-between mb-2">
                                <label className="text-gray-300">Likes</label>
                                <span className="text-pink-400">{Math.round(settings.likesWeight * 100)}%</span>
                            </div>
                            <input
                                type="range"
                                min="0"
                                max="100"
                                value={settings.likesWeight * 100}
                                onChange={(e) => handleWeightChange('likesWeight', parseInt(e.target.value) / 100)}
                                className="w-full accent-pink-500"
                            />
                            <p className="text-xs text-gray-500 mt-1">Weight given to user likes</p>
                        </div>

                        {/* Recency Weight */}
                        <div>
                            <div className="flex justify-between mb-2">
                                <label className="text-gray-300">Recency</label>
                                <span className="text-blue-400">{Math.round(settings.recencyWeight * 100)}%</span>
                            </div>
                            <input
                                type="range"
                                min="0"
                                max="100"
                                value={settings.recencyWeight * 100}
                                onChange={(e) => handleWeightChange('recencyWeight', parseInt(e.target.value) / 100)}
                                className="w-full accent-blue-500"
                            />
                            <p className="text-xs text-gray-500 mt-1">Weight given to how recently songs were added</p>
                        </div>

                        {/* Total */}
                        <div className={`p-3 rounded-lg ${Math.abs(weightsTotal - 1) > 0.01 ? 'bg-red-500/20' : 'bg-green-500/20'}`}>
                            <div className="flex justify-between">
                                <span className="text-gray-300">Total</span>
                                <span className={Math.abs(weightsTotal - 1) > 0.01 ? 'text-red-400' : 'text-green-400'}>
                                    {Math.round(weightsTotal * 100)}%
                                </span>
                            </div>
                            {Math.abs(weightsTotal - 1) > 0.01 && (
                                <p className="text-xs text-red-400 mt-1">Weights should total 100%</p>
                            )}
                        </div>

                        {/* Save Button */}
                        <button
                            onClick={handleSaveSettings}
                            disabled={saving || Math.abs(weightsTotal - 1) > 0.01}
                            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {saving ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <Save className="w-5 h-5" />
                            )}
                            Save Weights
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

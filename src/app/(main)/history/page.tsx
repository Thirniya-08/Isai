'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { trackingService } from '@/services/trackingService';
import { ListeningHistoryEntry } from '@/types';
import { Clock, Play, Calendar } from 'lucide-react';
import { usePlayer } from '@/contexts/PlayerContext';
import { SpotifyApi } from '@/lib/spotify';
import Image from 'next/image';

export default function HistoryPage() {
    const { userProfile, spotifyToken } = useAuth();
    const { play } = usePlayer();

    const [history, setHistory] = useState<ListeningHistoryEntry[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadHistory = async () => {
            if (!userProfile) {
                setLoading(false);
                return;
            }

            try {
                const historyData = await trackingService.getListeningHistory(userProfile.uid, 100);
                setHistory(historyData);
            } catch (error) {
                console.error('Error loading history:', error);
            } finally {
                setLoading(false);
            }
        };

        loadHistory();
    }, [userProfile]);

    // Group history by date
    const groupedHistory = history.reduce((groups, entry) => {
        const date = entry.playedAt.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });

        if (!groups[date]) {
            groups[date] = [];
        }
        groups[date].push(entry);
        return groups;
    }, {} as Record<string, ListeningHistoryEntry[]>);

    const handlePlayTrack = async (entry: ListeningHistoryEntry) => {
        if (!spotifyToken) return;

        try {
            const api = new SpotifyApi(spotifyToken);
            const track = await api.getTrack(entry.trackId);
            await play(track);
        } catch (error) {
            console.error('Error playing track:', error);
        }
    };

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        });
    };

    const formatDuration = (ms: number) => {
        const seconds = Math.floor(ms / 1000);
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    };

    return (
        <div className="p-6 lg:p-8">
            <header className="mb-8">
                <div className="flex items-center gap-3 mb-2">
                    <Clock className="w-8 h-8 text-[var(--accent-primary)]" />
                    <h1 className="text-3xl font-bold">Listening History</h1>
                </div>
                <p className="text-[var(--foreground-muted)]">
                    Your recently played songs
                </p>
            </header>

            {loading ? (
                <div className="space-y-6">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i}>
                            <div className="h-6 w-48 skeleton rounded mb-4" />
                            <div className="space-y-2">
                                {Array.from({ length: 5 }).map((_, j) => (
                                    <div key={j} className="flex items-center gap-4 p-2">
                                        <div className="w-10 h-10 rounded skeleton" />
                                        <div className="flex-1">
                                            <div className="h-4 rounded skeleton mb-2 w-48" />
                                            <div className="h-3 rounded skeleton w-32" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            ) : Object.keys(groupedHistory).length > 0 ? (
                <div className="space-y-8">
                    {Object.entries(groupedHistory).map(([date, entries]) => (
                        <section key={date}>
                            <div className="flex items-center gap-2 mb-4">
                                <Calendar className="w-4 h-4 text-[var(--foreground-muted)]" />
                                <h2 className="text-lg font-semibold text-[var(--foreground-muted)]">
                                    {date}
                                </h2>
                            </div>

                            <div className="space-y-1">
                                {entries.map((entry, index) => (
                                    <div
                                        key={`${entry.trackId}-${index}`}
                                        className="group flex items-center gap-4 p-2 rounded-md hover:bg-[var(--background-highlight)] cursor-pointer"
                                        onClick={() => handlePlayTrack(entry)}
                                    >
                                        {/* Time */}
                                        <div className="w-16 text-sm text-[var(--foreground-muted)]">
                                            {formatTime(entry.playedAt)}
                                        </div>

                                        {/* Album Art */}
                                        <div className="relative w-10 h-10 flex-shrink-0">
                                            {entry.albumImage ? (
                                                <Image
                                                    src={entry.albumImage}
                                                    alt={entry.albumName}
                                                    fill
                                                    className="object-cover rounded"
                                                />
                                            ) : (
                                                <div className="w-full h-full bg-[var(--background-highlight)] rounded flex items-center justify-center">
                                                    <span className="text-xs text-[var(--foreground-muted)]">♪</span>
                                                </div>
                                            )}
                                            <button className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded">
                                                <Play className="w-4 h-4 text-white" />
                                            </button>
                                        </div>

                                        {/* Track Info */}
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium truncate">{entry.trackName}</p>
                                            <p className="text-xs text-[var(--foreground-muted)] truncate">
                                                {entry.artistName}
                                            </p>
                                        </div>

                                        {/* Status indicators */}
                                        <div className="flex items-center gap-2">
                                            {entry.skipped && (
                                                <span className="text-xs text-[var(--warning)] bg-[var(--warning)]/10 px-2 py-0.5 rounded">
                                                    Skipped
                                                </span>
                                            )}
                                            {entry.completed && (
                                                <span className="text-xs text-[var(--accent-primary)] bg-[var(--accent-primary)]/10 px-2 py-0.5 rounded">
                                                    Completed
                                                </span>
                                            )}
                                        </div>

                                        {/* Duration */}
                                        <div className="w-12 text-right">
                                            <span className="text-sm text-[var(--foreground-muted)]">
                                                {formatDuration(entry.duration)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    ))}
                </div>
            ) : (
                <div className="text-center py-12">
                    <Clock className="w-16 h-16 text-[var(--foreground-muted)] mx-auto mb-4" />
                    <h3 className="text-xl font-bold mb-2">No listening history yet</h3>
                    <p className="text-[var(--foreground-muted)]">
                        Start playing songs to see your history here.
                    </p>
                </div>
            )}
        </div>
    );
}

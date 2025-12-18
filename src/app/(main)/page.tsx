'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { SpotifyApi, SpotifyTrack } from '@/lib/spotify';
import { SongCardGrid } from '@/components/song/SongCard';
import { IsaiSongGrid } from '@/components/song/IsaiSongCard';
import { getRecommendedSongs, getNewReleases } from '@/lib/musicService';
import { AdminSong } from '@/types/admin';
import { Clock, Sparkles, TrendingUp, Music, Disc3 } from 'lucide-react';

interface Section {
    title: string;
    icon: React.ReactNode;
    tracks: SpotifyTrack[];
    loading: boolean;
}

export default function HomePage() {
    const router = useRouter();
    const { spotifyToken, userProfile, isSpotifyConnected } = useAuth();

    // Isai songs (admin-uploaded) state
    const [isaiSongs, setIsaiSongs] = useState<AdminSong[]>([]);
    const [isaiLoading, setIsaiLoading] = useState(true);

    const [sections, setSections] = useState<Record<string, Section>>({
        recentlyPlayed: {
            title: 'Recently Played',
            icon: <Clock className="w-5 h-5" />,
            tracks: [],
            loading: true,
        },
        forYou: {
            title: 'Made For You',
            icon: <Sparkles className="w-5 h-5 text-[var(--accent-primary)]" />,
            tracks: [],
            loading: true,
        },
        trending: {
            title: 'Trending Tamil Songs',
            icon: <TrendingUp className="w-5 h-5" />,
            tracks: [],
            loading: true,
        },
        newReleases: {
            title: 'New Tamil Releases',
            icon: <Music className="w-5 h-5" />,
            tracks: [],
            loading: true,
        },
    });

    const [greeting, setGreeting] = useState('Good day');

    // Set greeting based on time
    useEffect(() => {
        const hour = new Date().getHours();
        if (hour >= 5 && hour < 12) setGreeting('Good morning');
        else if (hour >= 12 && hour < 17) setGreeting('Good afternoon');
        else if (hour >= 17 && hour < 21) setGreeting('Good evening');
        else setGreeting('Good night');
    }, []);

    // Fetch Isai songs (admin-uploaded) with recommendation weights
    useEffect(() => {
        const fetchIsaiSongs = async () => {
            try {
                const recommended = await getRecommendedSongs(
                    userProfile?.preferences ? {
                        genres: userProfile.preferences.genres,
                        moods: userProfile.preferences.moods
                    } : undefined,
                    12
                );
                setIsaiSongs(recommended);
            } catch (error) {
                console.error('Error fetching Isai songs:', error);
            } finally {
                setIsaiLoading(false);
            }
        };

        fetchIsaiSongs();
    }, [userProfile?.preferences]);

    // Fetch music data
    useEffect(() => {
        const fetchData = async () => {
            // If no Spotify token, stop loading and show connect message
            if (!spotifyToken) {
                setSections(prev => ({
                    recentlyPlayed: { ...prev.recentlyPlayed, loading: false },
                    forYou: { ...prev.forYou, loading: false },
                    trending: { ...prev.trending, loading: false },
                    newReleases: { ...prev.newReleases, loading: false },
                }));
                return;
            }

            const api = new SpotifyApi(spotifyToken);

            // Fetch recently played
            try {
                const recentlyPlayed = await api.getRecentlyPlayed(10);
                setSections(prev => ({
                    ...prev,
                    recentlyPlayed: {
                        ...prev.recentlyPlayed,
                        tracks: recentlyPlayed.items.map(item => item.track),
                        loading: false,
                    },
                }));
            } catch (e) {
                console.error('Error fetching recently played:', e);
                setSections(prev => ({
                    ...prev,
                    recentlyPlayed: { ...prev.recentlyPlayed, loading: false },
                }));
            }

            // Fetch Tamil songs for recommendations
            try {
                const tamilSongs = await api.searchTamilSongs('tamil songs', 20);
                setSections(prev => ({
                    ...prev,
                    forYou: {
                        ...prev.forYou,
                        tracks: tamilSongs.tracks?.items || [],
                        loading: false,
                    },
                }));
            } catch (e) {
                console.error('Error fetching recommendations:', e);
                setSections(prev => ({
                    ...prev,
                    forYou: { ...prev.forYou, loading: false },
                }));
            }

            // Fetch trending Tamil
            try {
                const trending = await api.searchTamilSongs('tamil hits 2024', 20);
                setSections(prev => ({
                    ...prev,
                    trending: {
                        ...prev.trending,
                        tracks: trending.tracks?.items || [],
                        loading: false,
                    },
                }));
            } catch (e) {
                console.error('Error fetching trending:', e);
                setSections(prev => ({
                    ...prev,
                    trending: { ...prev.trending, loading: false },
                }));
            }

            // Fetch new releases
            try {
                const newReleases = await api.searchTamilSongs('tamil new', 20);
                setSections(prev => ({
                    ...prev,
                    newReleases: {
                        ...prev.newReleases,
                        tracks: newReleases.tracks?.items || [],
                        loading: false,
                    },
                }));
            } catch (e) {
                console.error('Error fetching new releases:', e);
                setSections(prev => ({
                    ...prev,
                    newReleases: { ...prev.newReleases, loading: false },
                }));
            }
        };

        fetchData();
    }, [spotifyToken]);

    // Skeleton loader for tracks
    const SkeletonCard = () => (
        <div className="p-4 bg-[var(--background-card)] rounded-lg">
            <div className="aspect-square rounded-md skeleton mb-4" />
            <div className="h-4 rounded skeleton mb-2" />
            <div className="h-3 rounded skeleton w-2/3" />
        </div>
    );

    return (
        <div className="p-6 lg:p-8">
            {/* Header */}
            <header className="mb-8">
                <h1 className="text-3xl font-bold mb-2">
                    {greeting}, {userProfile?.displayName?.split(' ')[0] || 'there'}!
                </h1>
                {!isSpotifyConnected && (
                    <div className="mt-4 p-4 rounded-lg bg-[var(--accent-primary)]/10 border border-[var(--accent-primary)]/30">
                        <p className="text-sm text-[var(--foreground-muted)]">
                            <strong className="text-[var(--accent-primary)]">Connect Spotify</strong> to enable full playback and personalized recommendations.
                        </p>
                    </div>
                )}
            </header>

            {/* Quick Picks (Based on user preferences) */}
            {userProfile?.preferences && (
                <section className="mb-10">
                    <div className="flex items-center gap-2 mb-4">
                        <Sparkles className="w-5 h-5 text-[var(--accent-primary)]" />
                        <h2 className="text-xl font-bold">Quick Picks For You</h2>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                        {userProfile.preferences.genres.slice(0, 6).map((genre) => (
                            <button
                                key={genre}
                                onClick={() => router.push(`/search?q=${encodeURIComponent(`tamil ${genre.toLowerCase()}`)}`)}
                                className="flex items-center gap-3 bg-[var(--background-card)] hover:bg-[var(--background-highlight)] rounded-md overflow-hidden group transition-all"
                            >
                                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                                    <Music className="w-6 h-6" />
                                </div>
                                <span className="font-semibold text-sm truncate pr-3">{genre}</span>
                            </button>
                        ))}
                    </div>
                </section>
            )}

            {/* Isai Songs - Admin uploaded songs with recommendations */}
            <section className="mb-10">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <Disc3 className="w-5 h-5 text-purple-400" />
                        <h2 className="text-xl font-bold">Isai Collection</h2>
                    </div>
                    {isaiSongs.length > 6 && (
                        <button
                            onClick={() => router.push('/browse')}
                            className="text-sm text-[var(--foreground-muted)] hover:text-white hover:underline"
                        >
                            Show all
                        </button>
                    )}
                </div>

                {isaiLoading ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                        {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
                    </div>
                ) : isaiSongs.length > 0 ? (
                    <IsaiSongGrid songs={isaiSongs.slice(0, 6)} />
                ) : (
                    <p className="text-[var(--foreground-muted)] text-sm">
                        No songs uploaded yet. Check back soon!
                    </p>
                )}
            </section>

            {/* Song Sections */}
            {Object.entries(sections).map(([key, section]) => (
                <section key={key} className="mb-10">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            {section.icon}
                            <h2 className="text-xl font-bold">{section.title}</h2>
                        </div>
                        {section.tracks.length > 6 && (
                            <button
                                onClick={() => router.push(`/search?q=${encodeURIComponent(section.title)}`)}
                                className="text-sm text-[var(--foreground-muted)] hover:text-white hover:underline"
                            >
                                Show all
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                        {section.loading ? (
                            Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
                        ) : section.tracks.length > 0 ? (
                            section.tracks.slice(0, 6).map((track) => (
                                <SongCardGrid key={track.id} track={track} queue={section.tracks} />
                            ))
                        ) : (
                            <p className="col-span-full text-[var(--foreground-muted)] text-sm">
                                No tracks available. Connect Spotify to see personalized content.
                            </p>
                        )}
                    </div>
                </section>
            ))}
        </div>
    );
}

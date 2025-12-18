'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { SpotifyApi, SpotifyTrack } from '@/lib/spotify';
import { SongCard, SongCardGrid } from '@/components/song/SongCard';
import { trackingService } from '@/services/trackingService';
import { Search as SearchIcon, X, Clock, TrendingUp } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';

export default function SearchPage() {
    const searchParams = useSearchParams();
    const { spotifyToken, userProfile } = useAuth();

    // Initialize query from URL params
    const initialQuery = searchParams.get('q') || '';
    const [query, setQuery] = useState(initialQuery);
    const [results, setResults] = useState<SpotifyTrack[]>([]);
    const [loading, setLoading] = useState(false);
    const [recentSearches, setRecentSearches] = useState<string[]>([]);
    const [trendingTracks, setTrendingTracks] = useState<SpotifyTrack[]>([]);

    const debouncedQuery = useDebounce(query, 300);

    // Update query when URL changes
    useEffect(() => {
        const urlQuery = searchParams.get('q');
        if (urlQuery && urlQuery !== query) {
            setQuery(urlQuery);
        }
    }, [searchParams]);

    // Load recent searches
    useEffect(() => {
        const loadRecentSearches = async () => {
            if (!userProfile) return;
            const searches = await trackingService.getRecentSearches(userProfile.uid, 5);
            setRecentSearches(searches.map(s => s.query));
        };
        loadRecentSearches();
    }, [userProfile]);

    // Load trending on mount
    useEffect(() => {
        const loadTrending = async () => {
            if (!spotifyToken) return;

            try {
                const api = new SpotifyApi(spotifyToken);
                const trending = await api.searchTamilSongs('tamil trending hits', 12);
                setTrendingTracks(trending.tracks?.items || []);
            } catch (error) {
                console.error('Error loading trending:', error);
            }
        };
        loadTrending();
    }, [spotifyToken]);

    // Search when query changes
    useEffect(() => {
        const search = async () => {
            if (!debouncedQuery || !spotifyToken) {
                setResults([]);
                return;
            }

            setLoading(true);
            try {
                const api = new SpotifyApi(spotifyToken);
                const response = await api.searchTamilSongs(debouncedQuery, 30);
                setResults(response.tracks?.items || []);

                // Track search
                if (userProfile) {
                    await trackingService.trackSearch(
                        userProfile.uid,
                        debouncedQuery,
                        response.tracks?.items.length || 0
                    );
                }
            } catch (error) {
                console.error('Search error:', error);
                setResults([]);
            } finally {
                setLoading(false);
            }
        };

        search();
    }, [debouncedQuery, spotifyToken, userProfile]);

    const handleQuickSearch = (term: string) => {
        setQuery(term);
    };

    const clearSearch = () => {
        setQuery('');
        setResults([]);
    };

    // Genre/Category cards for browsing
    const categories = [
        { name: 'Film Songs', gradient: 'from-purple-600 to-pink-500' },
        { name: 'Devotional', gradient: 'from-yellow-500 to-orange-500' },
        { name: 'Romantic', gradient: 'from-pink-500 to-red-500' },
        { name: 'Party', gradient: 'from-green-500 to-teal-500' },
        { name: 'Melody', gradient: 'from-blue-500 to-purple-500' },
        { name: 'Folk', gradient: 'from-orange-500 to-yellow-500' },
        { name: 'Classical', gradient: 'from-indigo-500 to-blue-500' },
        { name: 'Hip Hop', gradient: 'from-gray-700 to-gray-900' },
    ];

    return (
        <div className="p-6 lg:p-8">
            {/* Search Header */}
            <header className="mb-8">
                <div className="relative max-w-xl">
                    <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--foreground-muted)]" />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search Tamil songs, artists, albums..."
                        className="w-full bg-[var(--background-card)] border border-[var(--border)] rounded-full py-3 pl-12 pr-12 text-white placeholder-[var(--foreground-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                    />
                    {query && (
                        <button
                            onClick={clearSearch}
                            className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-[var(--foreground-muted)] hover:text-white"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </header>

            {/* Search Results */}
            {query ? (
                <section>
                    <h2 className="text-xl font-bold mb-4">
                        {loading ? 'Searching...' : `Results for "${query}"`}
                    </h2>

                    {loading ? (
                        <div className="space-y-2">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <div key={i} className="flex items-center gap-4 p-2">
                                    <div className="w-10 h-10 rounded skeleton" />
                                    <div className="flex-1">
                                        <div className="h-4 rounded skeleton mb-2 w-48" />
                                        <div className="h-3 rounded skeleton w-32" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : results.length > 0 ? (
                        <div className="space-y-1">
                            {results.map((track, index) => (
                                <SongCard
                                    key={track.id}
                                    track={track}
                                    index={index}
                                    showIndex={true}
                                    queue={results}
                                />
                            ))}
                        </div>
                    ) : (
                        <p className="text-[var(--foreground-muted)]">
                            No results found. Try a different search term.
                        </p>
                    )}
                </section>
            ) : (
                <>
                    {/* Recent Searches */}
                    {recentSearches.length > 0 && (
                        <section className="mb-8">
                            <div className="flex items-center gap-2 mb-4">
                                <Clock className="w-5 h-5 text-[var(--foreground-muted)]" />
                                <h2 className="text-xl font-bold">Recent Searches</h2>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {recentSearches.map((term, i) => (
                                    <button
                                        key={i}
                                        onClick={() => handleQuickSearch(term)}
                                        className="px-4 py-2 bg-[var(--background-card)] hover:bg-[var(--background-highlight)] rounded-full text-sm transition-colors"
                                    >
                                        {term}
                                    </button>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Browse Categories */}
                    <section className="mb-8">
                        <h2 className="text-xl font-bold mb-4">Browse Tamil Music</h2>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                            {categories.map((category) => (
                                <button
                                    key={category.name}
                                    onClick={() => handleQuickSearch(`tamil ${category.name.toLowerCase()}`)}
                                    className={`p-6 rounded-lg bg-gradient-to-br ${category.gradient} hover:scale-105 transition-transform text-left`}
                                >
                                    <h3 className="font-bold text-lg">{category.name}</h3>
                                </button>
                            ))}
                        </div>
                    </section>

                    {/* Trending */}
                    {trendingTracks.length > 0 && (
                        <section>
                            <div className="flex items-center gap-2 mb-4">
                                <TrendingUp className="w-5 h-5 text-[var(--accent-primary)]" />
                                <h2 className="text-xl font-bold">Trending Now</h2>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                                {trendingTracks.map((track) => (
                                    <SongCardGrid key={track.id} track={track} queue={trendingTracks} />
                                ))}
                            </div>
                        </section>
                    )}
                </>
            )}
        </div>
    );
}

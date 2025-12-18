'use client';

import { useState } from 'react';
import { Play, Pause, Heart, ListPlus, Music } from 'lucide-react';
import { usePlayer } from '@/contexts/PlayerContext';
import { AdminSong } from '@/types/admin';
import { SpotifyTrack } from '@/lib/spotify';

interface IsaiSongCardProps {
    song: AdminSong;
    queue?: AdminSong[];
}

// Convert AdminSong to SpotifyTrack format for player
function adminSongToSpotifyTrack(song: AdminSong): SpotifyTrack {
    return {
        id: song.id,
        name: song.title,
        uri: `isai:track:${song.id}`,
        duration_ms: song.duration * 1000,
        preview_url: song.audioUrl,
        popularity: song.plays || 0,
        album: {
            id: song.id,
            name: song.title,
            uri: `isai:album:${song.id}`,
            images: song.artworkUrl ? [{ url: song.artworkUrl, width: 300, height: 300 }] : [],
            release_date: song.releaseDate || '',
            artists: [{ id: song.artistId, name: song.artistName, uri: '' }]
        },
        artists: [
            { id: song.artistId, name: song.artistName, uri: '' }
        ]
    };
}

export function IsaiSongCard({ song, queue = [] }: IsaiSongCardProps) {
    const { currentTrack, isPlaying, play, pause, resume } = usePlayer();
    const [isLiked, setIsLiked] = useState(false);

    const isCurrentTrack = currentTrack?.id === song.id;

    const handlePlay = async () => {
        if (isCurrentTrack) {
            if (isPlaying) {
                await pause();
            } else {
                await resume();
            }
        } else {
            const track = adminSongToSpotifyTrack(song);
            const queueTracks = queue.map(adminSongToSpotifyTrack);
            await play(track, queueTracks);
        }
    };

    const formatDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="group relative p-4 rounded-xl bg-[var(--background-card)] hover:bg-[var(--background-highlight)] transition-all duration-300">
            {/* Artwork */}
            <div className="relative aspect-square rounded-lg overflow-hidden mb-3">
                {song.artworkUrl ? (
                    <img
                        src={song.artworkUrl}
                        alt={song.title}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                        <Music className="w-12 h-12 text-white/50" />
                    </div>
                )}

                {/* Play button overlay */}
                <button
                    onClick={handlePlay}
                    className={`absolute bottom-2 right-2 w-12 h-12 rounded-full bg-[var(--accent-primary)] flex items-center justify-center shadow-lg transition-all duration-300 ${isCurrentTrack ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0'
                        }`}
                >
                    {isCurrentTrack && isPlaying ? (
                        <Pause className="w-5 h-5 text-black fill-current" />
                    ) : (
                        <Play className="w-5 h-5 text-black fill-current ml-0.5" />
                    )}
                </button>
            </div>

            {/* Info */}
            <div className="space-y-1">
                <h3 className="font-semibold text-white truncate">
                    {song.title}
                </h3>
                <p className="text-sm text-[var(--foreground-muted)] truncate">
                    {song.artistName}
                </p>
                {song.genreNames && song.genreNames.length > 0 && (
                    <p className="text-xs text-[var(--foreground-muted)] truncate">
                        {song.genreNames.join(' • ')}
                    </p>
                )}
            </div>

            {/* Duration badge */}
            <div className="absolute top-6 right-6 px-2 py-0.5 rounded text-xs bg-black/60 text-white">
                {formatDuration(song.duration)}
            </div>
        </div>
    );
}

// Grid view component
export function IsaiSongGrid({ songs }: { songs: AdminSong[] }) {
    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {songs.map(song => (
                <IsaiSongCard key={song.id} song={song} queue={songs} />
            ))}
        </div>
    );
}

// List view for sidebar or small spaces
export function IsaiSongList({ songs }: { songs: AdminSong[] }) {
    const { currentTrack, isPlaying, play, pause, resume } = usePlayer();

    const handlePlay = async (song: AdminSong) => {
        if (currentTrack?.id === song.id) {
            if (isPlaying) {
                await pause();
            } else {
                await resume();
            }
        } else {
            const track = adminSongToSpotifyTrack(song);
            const queueTracks = songs.map(adminSongToSpotifyTrack);
            await play(track, queueTracks);
        }
    };

    const formatDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="space-y-2">
            {songs.map(song => {
                const isCurrentTrack = currentTrack?.id === song.id;
                return (
                    <div
                        key={song.id}
                        onClick={() => handlePlay(song)}
                        className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${isCurrentTrack ? 'bg-purple-500/20' : 'hover:bg-[var(--background-highlight)]'
                            }`}
                    >
                        <div className="w-10 h-10 rounded bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center overflow-hidden flex-shrink-0">
                            {song.artworkUrl ? (
                                <img src={song.artworkUrl} alt={song.title} className="w-full h-full object-cover" />
                            ) : (
                                <Music className="w-4 h-4 text-white/50" />
                            )}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className={`font-medium truncate ${isCurrentTrack ? 'text-purple-400' : 'text-white'}`}>
                                {song.title}
                            </p>
                            <p className="text-xs text-[var(--foreground-muted)] truncate">
                                {song.artistName}
                            </p>
                        </div>
                        <span className="text-xs text-[var(--foreground-muted)]">
                            {formatDuration(song.duration)}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

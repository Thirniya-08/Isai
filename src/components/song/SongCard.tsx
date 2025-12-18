'use client';

import { SpotifyTrack, SpotifyApi } from '@/lib/spotify';
import { Play, Pause, Heart, Plus, ListPlus } from 'lucide-react';
import { usePlayer } from '@/contexts/PlayerContext';
import { useAuth } from '@/contexts/AuthContext';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { AddToPlaylistModal } from './AddToPlaylistModal';

interface SongCardProps {
    track: SpotifyTrack;
    index?: number;
    showIndex?: boolean;
    queue?: SpotifyTrack[];
    onAddToPlaylist?: (track: SpotifyTrack) => void;
}

export function SongCard({ track, index, showIndex, queue = [], onAddToPlaylist }: SongCardProps) {
    const { currentTrack, isPlaying, play, pause, resume, addToQueue } = usePlayer();
    const { spotifyToken } = useAuth();
    const [isHovered, setIsHovered] = useState(false);
    const [isLiked, setIsLiked] = useState(false);
    const [isLikeLoading, setIsLikeLoading] = useState(false);
    const [isPlaylistModalOpen, setIsPlaylistModalOpen] = useState(false);

    const isCurrentTrack = currentTrack?.id === track.id;
    const isCurrentlyPlaying = isCurrentTrack && isPlaying;

    // Check if track is liked
    useEffect(() => {
        const checkLiked = async () => {
            if (!spotifyToken) return;
            try {
                const api = new SpotifyApi(spotifyToken);
                const [liked] = await api.checkSavedTracks([track.id]);
                setIsLiked(liked);
            } catch (e) {
                console.error('Error checking liked status:', e);
            }
        };
        checkLiked();
    }, [track.id, spotifyToken]);

    const handlePlay = async () => {
        if (isCurrentTrack) {
            if (isPlaying) {
                await pause();
            } else {
                await resume();
            }
        } else {
            await play(track, queue);
        }
    };

    const handleLike = async () => {
        if (!spotifyToken) return;

        setIsLikeLoading(true);
        try {
            const api = new SpotifyApi(spotifyToken);
            if (isLiked) {
                await api.removeTrack(track.id);
            } else {
                await api.saveTrack(track.id);
            }
            setIsLiked(!isLiked);
        } catch (e) {
            console.error('Error toggling like:', e);
        } finally {
            setIsLikeLoading(false);
        }
    };

    const formatDuration = (ms: number) => {
        const seconds = Math.floor(ms / 1000);
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    };

    return (
        <div
            className={`
        group flex items-center gap-4 p-2 rounded-md
        transition-all duration-200
        ${isCurrentTrack ? 'bg-[var(--background-highlight)]' : 'hover:bg-[var(--background-highlight)]'}
      `}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {/* Index or Play Button */}
            <div className="w-8 flex justify-center">
                {isHovered || isCurrentlyPlaying ? (
                    <button
                        onClick={handlePlay}
                        className="text-white"
                    >
                        {isCurrentlyPlaying ? (
                            <Pause className="w-4 h-4" />
                        ) : (
                            <Play className="w-4 h-4" />
                        )}
                    </button>
                ) : showIndex && index !== undefined ? (
                    <span className={`text-sm ${isCurrentTrack ? 'text-[var(--accent-primary)]' : 'text-[var(--foreground-muted)]'}`}>
                        {index + 1}
                    </span>
                ) : (
                    <div className="w-4" />
                )}
            </div>

            {/* Album Art */}
            <div className="relative w-10 h-10 flex-shrink-0">
                {track.album.images[0] ? (
                    <Image
                        src={track.album.images[0].url}
                        alt={track.album.name}
                        fill
                        className="object-cover rounded"
                    />
                ) : (
                    <div className="w-full h-full bg-[var(--background-highlight)] rounded flex items-center justify-center">
                        <span className="text-xs text-[var(--foreground-muted)]">♪</span>
                    </div>
                )}
            </div>

            {/* Track Info */}
            <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium truncate ${isCurrentTrack ? 'text-[var(--accent-primary)]' : ''}`}>
                    {track.name}
                </p>
                <p className="text-xs text-[var(--foreground-muted)] truncate">
                    {track.artists.map(a => a.name).join(', ')}
                </p>
            </div>

            {/* Album Name (hide on mobile) */}
            <div className="hidden md:block w-48 min-w-0">
                <p className="text-sm text-[var(--foreground-muted)] truncate">
                    {track.album.name}
                </p>
            </div>

            {/* Actions */}
            <div className={`flex items-center gap-1 ${isHovered ? 'opacity-100' : 'opacity-0'} transition-opacity`}>
                <button
                    onClick={handleLike}
                    disabled={isLikeLoading || !spotifyToken}
                    className={`p-2 ${isLiked ? 'text-[var(--accent-primary)]' : 'text-[var(--foreground-muted)] hover:text-white'} disabled:opacity-50`}
                    title={isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
                >
                    <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                </button>
                <button
                    onClick={() => setIsPlaylistModalOpen(true)}
                    className="p-2 text-[var(--foreground-muted)] hover:text-white"
                    title="Add to playlist"
                >
                    <ListPlus className="w-4 h-4" />
                </button>
                <button
                    onClick={() => addToQueue(track)}
                    className="p-2 text-[var(--foreground-muted)] hover:text-white"
                    title="Add to queue"
                >
                    <Plus className="w-4 h-4" />
                </button>
            </div>

            {/* Duration */}
            <div className="w-12 text-right">
                <span className="text-sm text-[var(--foreground-muted)]">
                    {formatDuration(track.duration_ms)}
                </span>
            </div>

            {/* Add to Playlist Modal */}
            <AddToPlaylistModal
                isOpen={isPlaylistModalOpen}
                onClose={() => setIsPlaylistModalOpen(false)}
                track={track}
            />
        </div>
    );
}

// Grid card variant for featured sections
export function SongCardGrid({ track, queue = [] }: { track: SpotifyTrack; queue?: SpotifyTrack[] }) {
    const { currentTrack, isPlaying, play, pause, resume } = usePlayer();
    const [isHovered, setIsHovered] = useState(false);

    const isCurrentTrack = currentTrack?.id === track.id;
    const isCurrentlyPlaying = isCurrentTrack && isPlaying;

    const handlePlay = async () => {
        if (isCurrentTrack) {
            if (isPlaying) {
                await pause();
            } else {
                await resume();
            }
        } else {
            await play(track, queue);
        }
    };

    return (
        <div
            className="p-4 bg-[var(--background-card)] rounded-lg card-hover cursor-pointer"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={handlePlay}
        >
            <div className="relative mb-4">
                {track.album.images[0] ? (
                    <div className="relative aspect-square rounded-md overflow-hidden shadow-lg">
                        <Image
                            src={track.album.images[0].url}
                            alt={track.album.name}
                            fill
                            className="object-cover"
                        />
                    </div>
                ) : (
                    <div className="aspect-square rounded-md bg-[var(--background-highlight)] flex items-center justify-center">
                        <span className="text-4xl text-[var(--foreground-muted)]">♪</span>
                    </div>
                )}

                {/* Play button overlay */}
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        handlePlay();
                    }}
                    className={`
            play-button absolute bottom-2 right-2
            w-12 h-12 rounded-full
            bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)]
            flex items-center justify-center
            shadow-lg hover:scale-105 transition-all
            ${isHovered || isCurrentlyPlaying ? 'opacity-100 translate-y-0' : ''}
          `}
                >
                    {isCurrentlyPlaying ? (
                        <Pause className="w-5 h-5 text-black" />
                    ) : (
                        <Play className="w-5 h-5 text-black ml-0.5" />
                    )}
                </button>

                {/* Playing indicator */}
                {isCurrentlyPlaying && (
                    <div className="absolute top-2 left-2 flex gap-0.5">
                        {[1, 2, 3, 4].map((i) => (
                            <div
                                key={i}
                                className="w-1 bg-[var(--accent-primary)] rounded equalizer-bar"
                                style={{ height: '16px' }}
                            />
                        ))}
                    </div>
                )}
            </div>

            <h3 className={`font-bold truncate ${isCurrentTrack ? 'text-[var(--accent-primary)]' : ''}`}>
                {track.name}
            </h3>
            <p className="text-sm text-[var(--foreground-muted)] truncate mt-1">
                {track.artists.map(a => a.name).join(', ')}
            </p>
        </div>
    );
}

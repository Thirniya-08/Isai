'use client';

import { useAuth } from '@/contexts/AuthContext';
import { usePlayer } from '@/contexts/PlayerContext';
import {
    Play,
    Pause,
    SkipBack,
    SkipForward,
    Shuffle,
    Repeat,
    Repeat1,
    Volume2,
    VolumeX,
    Volume1,
    Heart,
    ListMusic,
    Maximize2
} from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { trackingService } from '@/services/trackingService';
import Image from 'next/image';

export function Player() {
    const { userProfile } = useAuth();
    const {
        currentTrack,
        isPlaying,
        progress,
        duration,
        volume,
        isMuted,
        shuffle,
        repeat,
        queue,
        isPremium,
        play,
        pause,
        resume,
        next,
        previous,
        seek,
        setVolume,
        toggleMute,
        toggleShuffle,
        setRepeat,
    } = usePlayer();

    const [isLiked, setIsLiked] = useState(false);
    const [showQueue, setShowQueue] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [localProgress, setLocalProgress] = useState(progress);

    // Update local progress when not dragging
    useEffect(() => {
        if (!isDragging) {
            setLocalProgress(progress);
        }
    }, [progress, isDragging]);

    // Format time from milliseconds
    const formatTime = (ms: number) => {
        const seconds = Math.floor(ms / 1000);
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    };

    // Handle progress bar change
    const handleProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = Number(e.target.value);
        setLocalProgress(newValue);
    };

    // Handle progress bar mouse up
    const handleProgressMouseUp = (e: React.MouseEvent<HTMLInputElement>) => {
        const newValue = Number((e.target as HTMLInputElement).value);
        seek(newValue);
        setIsDragging(false);
    };

    // Handle like toggle
    const handleLikeToggle = async () => {
        if (!currentTrack || !userProfile) return;
        const newLiked = !isLiked;
        setIsLiked(newLiked);
        await trackingService.trackLike(userProfile.uid, currentTrack, newLiked);
    };

    // Handle repeat cycle
    const handleRepeatCycle = () => {
        if (repeat === 'off') setRepeat('context');
        else if (repeat === 'context') setRepeat('track');
        else setRepeat('off');
    };

    // Handle volume change
    const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setVolume(Number(e.target.value));
    };

    // Get volume icon
    const VolumeIcon = isMuted || volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2;

    // Get repeat icon
    const RepeatIcon = repeat === 'track' ? Repeat1 : Repeat;

    if (!currentTrack) {
        return (
            <footer className="fixed bottom-0 left-0 right-0 h-20 bg-[var(--player-background)] border-t border-[var(--border)] flex items-center justify-center">
                <p className="text-[var(--foreground-muted)] text-sm">
                    Select a song to start playing
                </p>
            </footer>
        );
    }

    return (
        <footer className="fixed bottom-0 left-0 right-0 h-24 bg-[var(--player-background)] border-t border-[var(--border)] px-4 z-50">
            <div className="h-full flex items-center justify-between max-w-screen-2xl mx-auto">
                {/* Current Track Info */}
                <div className="flex items-center gap-4 w-72 min-w-0">
                    {currentTrack.album.images[0] && (
                        <div className="relative w-14 h-14 flex-shrink-0">
                            <Image
                                src={currentTrack.album.images[0].url}
                                alt={currentTrack.album.name}
                                fill
                                className="object-cover rounded"
                            />
                        </div>
                    )}
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate hover:underline cursor-pointer">
                            {currentTrack.name}
                        </p>
                        <p className="text-xs text-[var(--foreground-muted)] truncate">
                            {currentTrack.artists.map(a => a.name).join(', ')}
                        </p>
                    </div>
                    <button
                        onClick={handleLikeToggle}
                        className={`p-2 rounded-full transition-colors ${isLiked
                                ? 'text-[var(--accent-primary)]'
                                : 'text-[var(--foreground-muted)] hover:text-white'
                            }`}
                    >
                        <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                    </button>
                </div>

                {/* Player Controls */}
                <div className="flex flex-col items-center gap-2 flex-1 max-w-xl">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={toggleShuffle}
                            className={`p-2 rounded-full transition-colors ${shuffle
                                    ? 'text-[var(--accent-primary)]'
                                    : 'text-[var(--foreground-muted)] hover:text-white'
                                }`}
                        >
                            <Shuffle className="w-4 h-4" />
                        </button>

                        <button
                            onClick={previous}
                            className="p-2 text-[var(--foreground-muted)] hover:text-white transition-colors"
                        >
                            <SkipBack className="w-5 h-5" />
                        </button>

                        <button
                            onClick={isPlaying ? pause : resume}
                            className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform"
                        >
                            {isPlaying ? (
                                <Pause className="w-5 h-5" />
                            ) : (
                                <Play className="w-5 h-5 ml-0.5" />
                            )}
                        </button>

                        <button
                            onClick={next}
                            disabled={queue.length === 0}
                            className="p-2 text-[var(--foreground-muted)] hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <SkipForward className="w-5 h-5" />
                        </button>

                        <button
                            onClick={handleRepeatCycle}
                            className={`p-2 rounded-full transition-colors ${repeat !== 'off'
                                    ? 'text-[var(--accent-primary)]'
                                    : 'text-[var(--foreground-muted)] hover:text-white'
                                }`}
                        >
                            <RepeatIcon className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full flex items-center gap-2">
                        <span className="text-xs text-[var(--foreground-muted)] w-10 text-right">
                            {formatTime(localProgress)}
                        </span>
                        <div className="flex-1 relative group">
                            <input
                                type="range"
                                min={0}
                                max={duration}
                                value={localProgress}
                                onChange={handleProgressChange}
                                onMouseDown={() => setIsDragging(true)}
                                onMouseUp={handleProgressMouseUp}
                                className="w-full h-1 bg-[var(--player-progress-bg)] rounded-full appearance-none cursor-pointer group-hover:h-1.5 transition-all"
                                style={{
                                    background: `linear-gradient(to right, var(--player-progress) ${(localProgress / duration) * 100}%, var(--player-progress-bg) ${(localProgress / duration) * 100}%)`,
                                }}
                            />
                        </div>
                        <span className="text-xs text-[var(--foreground-muted)] w-10">
                            {formatTime(duration)}
                        </span>
                    </div>
                </div>

                {/* Volume & Queue Controls */}
                <div className="flex items-center gap-3 w-72 justify-end">
                    {!isPremium && (
                        <span className="text-xs text-[var(--warning)] bg-[var(--warning)]/10 px-2 py-1 rounded">
                            Preview
                        </span>
                    )}

                    <button
                        onClick={() => setShowQueue(!showQueue)}
                        className={`p-2 rounded-full transition-colors ${showQueue
                                ? 'text-[var(--accent-primary)]'
                                : 'text-[var(--foreground-muted)] hover:text-white'
                            }`}
                    >
                        <ListMusic className="w-4 h-4" />
                    </button>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={toggleMute}
                            className="p-2 text-[var(--foreground-muted)] hover:text-white transition-colors"
                        >
                            <VolumeIcon className="w-4 h-4" />
                        </button>
                        <input
                            type="range"
                            min={0}
                            max={100}
                            value={volume}
                            onChange={handleVolumeChange}
                            className="w-24 h-1 bg-[var(--player-progress-bg)] rounded-full appearance-none cursor-pointer"
                            style={{
                                background: `linear-gradient(to right, var(--foreground) ${volume}%, var(--player-progress-bg) ${volume}%)`,
                            }}
                        />
                    </div>

                    <button className="p-2 text-[var(--foreground-muted)] hover:text-white transition-colors">
                        <Maximize2 className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </footer>
    );
}

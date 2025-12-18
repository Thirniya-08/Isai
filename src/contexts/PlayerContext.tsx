'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { SpotifyTrack, SpotifyApi } from '@/lib/spotify';
import { RepeatMode } from '@/types';
import { useAuth } from './AuthContext';
import { trackingService } from '@/services/trackingService';

interface PlayerContextType {
    // State
    currentTrack: SpotifyTrack | null;
    queue: SpotifyTrack[];
    history: SpotifyTrack[];
    isPlaying: boolean;
    progress: number;
    duration: number;
    volume: number;
    isMuted: boolean;
    shuffle: boolean;
    repeat: RepeatMode;
    deviceId: string | null;
    isReady: boolean;
    isPremium: boolean;

    // Actions
    play: (track?: SpotifyTrack, queue?: SpotifyTrack[]) => Promise<void>;
    pause: () => Promise<void>;
    resume: () => Promise<void>;
    next: () => Promise<void>;
    previous: () => Promise<void>;
    seek: (position: number) => Promise<void>;
    setVolume: (volume: number) => void;
    toggleMute: () => void;
    toggleShuffle: () => void;
    setRepeat: (mode: RepeatMode) => void;
    addToQueue: (track: SpotifyTrack) => void;
    removeFromQueue: (index: number) => void;
    clearQueue: () => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
    const { spotifyToken, userProfile, refreshSpotifyToken } = useAuth();

    // Player state
    const [currentTrack, setCurrentTrack] = useState<SpotifyTrack | null>(null);
    const [queue, setQueue] = useState<SpotifyTrack[]>([]);
    const [history, setHistory] = useState<SpotifyTrack[]>([]);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolumeState] = useState(50);
    const [isMuted, setIsMuted] = useState(false);
    const [shuffle, setShuffle] = useState(false);
    const [repeat, setRepeatState] = useState<RepeatMode>('off');
    const [deviceId, setDeviceId] = useState<string | null>(null);
    const [isReady, setIsReady] = useState(false);
    const [isPremium, setIsPremium] = useState(false);

    // Refs
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const playerRef = useRef<Spotify.Player | null>(null);
    const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const playStartTimeRef = useRef<number>(0);
    const spotifyApiRef = useRef<SpotifyApi | null>(null);

    // Update Spotify API instance when token changes
    useEffect(() => {
        if (spotifyToken) {
            spotifyApiRef.current = new SpotifyApi(spotifyToken);
        } else {
            spotifyApiRef.current = null;
        }
    }, [spotifyToken]);

    // Initialize Spotify Web Playback SDK (for Premium users)
    useEffect(() => {
        if (!spotifyToken) return;

        // Check if user is Premium
        const checkPremium = async () => {
            try {
                const api = new SpotifyApi(spotifyToken);
                const user = await api.getMe();
                setIsPremium(user.product === 'premium');
            } catch (error) {
                console.error('Error checking premium status:', error);
                setIsPremium(false);
            }
        };

        checkPremium();
    }, [spotifyToken]);

    // Initialize Spotify SDK for Premium users
    useEffect(() => {
        if (!spotifyToken || !isPremium) return;

        const script = document.createElement('script');
        script.src = 'https://sdk.scdn.co/spotify-player.js';
        script.async = true;
        document.body.appendChild(script);

        window.onSpotifyWebPlaybackSDKReady = () => {
            const player = new window.Spotify.Player({
                name: 'Tamil Music App',
                getOAuthToken: async (cb) => {
                    let token = spotifyToken;
                    // Try to refresh if needed
                    if (!token) {
                        token = await refreshSpotifyToken() || '';
                    }
                    cb(token);
                },
                volume: volume / 100,
            });

            player.addListener('ready', ({ device_id }) => {
                console.log('Spotify Player ready with device ID:', device_id);
                setDeviceId(device_id);
                setIsReady(true);
            });

            player.addListener('not_ready', ({ device_id }) => {
                console.log('Device ID has gone offline:', device_id);
                setIsReady(false);
            });

            player.addListener('player_state_changed', (state) => {
                if (!state) return;

                setIsPlaying(!state.paused);
                setProgress(state.position);
                setDuration(state.duration);

                if (state.track_window.current_track) {
                    const track = state.track_window.current_track;
                    setCurrentTrack({
                        id: track.id || '',
                        name: track.name,
                        uri: track.uri,
                        duration_ms: state.duration,
                        album: {
                            id: track.album.uri.split(':')[2],
                            name: track.album.name,
                            uri: track.album.uri,
                            images: track.album.images,
                            release_date: '',
                            artists: [],
                        },
                        artists: track.artists.map(a => ({
                            id: a.uri.split(':')[2],
                            name: a.name,
                            uri: a.uri,
                        })),
                        preview_url: null,
                        popularity: 0,
                    });
                }
            });

            player.connect();
            playerRef.current = player;
        };

        return () => {
            if (playerRef.current) {
                playerRef.current.disconnect();
            }
            script.remove();
        };
    }, [spotifyToken, isPremium, refreshSpotifyToken, volume]);

    // Initialize HTML5 Audio for preview playback (non-Premium)
    useEffect(() => {
        if (isPremium) return; // Premium users use Spotify SDK

        if (!audioRef.current) {
            audioRef.current = new Audio();
            audioRef.current.volume = volume / 100;

            audioRef.current.addEventListener('ended', () => {
                handleTrackEnd();
            });

            audioRef.current.addEventListener('timeupdate', () => {
                if (audioRef.current) {
                    setProgress(audioRef.current.currentTime * 1000);
                }
            });

            audioRef.current.addEventListener('loadedmetadata', () => {
                if (audioRef.current) {
                    setDuration(audioRef.current.duration * 1000);
                }
            });

            setIsReady(true);
        }

        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
        };
    }, [isPremium, volume]);

    // Handle track end
    const handleTrackEnd = useCallback(async () => {
        // Track completion for analytics
        if (currentTrack && userProfile) {
            const listenedDuration = Date.now() - playStartTimeRef.current;
            trackingService.trackListeningComplete(userProfile.uid, currentTrack, listenedDuration, true);
        }

        if (repeat === 'track') {
            // Replay current track
            if (isPremium && deviceId && spotifyApiRef.current) {
                await spotifyApiRef.current.seek(0, deviceId);
                await spotifyApiRef.current.play(deviceId, [currentTrack!.uri]);
            } else if (audioRef.current) {
                audioRef.current.currentTime = 0;
                audioRef.current.play();
            }
        } else if (queue.length > 0) {
            // Play next in queue
            const nextTrack = shuffle
                ? queue[Math.floor(Math.random() * queue.length)]
                : queue[0];

            if (currentTrack) {
                setHistory(prev => [...prev.slice(-49), currentTrack]);
            }

            setQueue(prev => prev.filter(t => t.id !== nextTrack.id));
            await playTrack(nextTrack);
        } else if (repeat === 'context' && history.length > 0) {
            // Restart from beginning of history
            setQueue([...history]);
            setHistory([]);
            const firstTrack = history[0];
            await playTrack(firstTrack);
        } else {
            setIsPlaying(false);
        }
    }, [currentTrack, queue, history, repeat, shuffle, isPremium, deviceId, userProfile]);

    // Play a track
    const playTrack = useCallback(async (track: SpotifyTrack) => {
        setCurrentTrack(track);
        setProgress(0);
        setDuration(track.duration_ms);
        playStartTimeRef.current = Date.now();

        // Track play event
        if (userProfile) {
            trackingService.trackPlay(userProfile.uid, track);
        }

        console.log(`Playing track: ${track.name}`, {
            isPremium,
            deviceId,
            hasPreviewUrl: !!track.preview_url,
            previewUrl: track.preview_url
        });

        if (isPremium && deviceId && spotifyApiRef.current) {
            try {
                await spotifyApiRef.current.play(deviceId, [track.uri]);
                setIsPlaying(true);
                console.log('Playing via Spotify SDK');
            } catch (error) {
                console.error('Spotify playback error:', error);
                // Fallback to preview
                if (track.preview_url && audioRef.current) {
                    console.log('Falling back to preview playback');
                    audioRef.current.src = track.preview_url;
                    try {
                        await audioRef.current.play();
                        setIsPlaying(true);
                    } catch (audioError) {
                        console.error('Preview playback error:', audioError);
                    }
                } else {
                    console.warn('No preview URL available for fallback');
                }
            }
        } else if (track.preview_url) {
            // Initialize audio if not already done
            if (!audioRef.current) {
                audioRef.current = new Audio();
                audioRef.current.volume = volume / 100;
                audioRef.current.addEventListener('ended', () => handleTrackEnd());
                audioRef.current.addEventListener('error', (e) => {
                    console.error('Audio element error:', e);
                });
            }

            console.log('Playing preview URL:', track.preview_url);
            audioRef.current.src = track.preview_url;
            try {
                await audioRef.current.play();
                setIsPlaying(true);
                console.log('Preview playback started');
            } catch (error) {
                console.error('Error playing preview:', error);
                setIsPlaying(false);
            }
        } else {
            console.warn('No preview URL available for this track:', track.name);
            // Still set the track as current to show it in the player
            setIsPlaying(false);
        }
    }, [isPremium, deviceId, userProfile, volume, handleTrackEnd]);

    // Player actions
    const play = useCallback(async (track?: SpotifyTrack, newQueue?: SpotifyTrack[]) => {
        if (track) {
            if (currentTrack) {
                setHistory(prev => [...prev.slice(-49), currentTrack]);
            }
            if (newQueue) {
                setQueue(newQueue.filter(t => t.id !== track.id));
            }
            await playTrack(track);
        } else if (currentTrack) {
            await resume();
        }
    }, [currentTrack, playTrack]);

    const pause = useCallback(async () => {
        if (isPremium && deviceId && spotifyApiRef.current) {
            await spotifyApiRef.current.pause(deviceId);
        } else if (audioRef.current) {
            audioRef.current.pause();
        }
        setIsPlaying(false);
    }, [isPremium, deviceId]);

    const resume = useCallback(async () => {
        if (isPremium && deviceId && spotifyApiRef.current && currentTrack) {
            await spotifyApiRef.current.play(deviceId, [currentTrack.uri], undefined, progress);
        } else if (audioRef.current) {
            await audioRef.current.play();
        }
        setIsPlaying(true);
    }, [isPremium, deviceId, currentTrack, progress]);

    const next = useCallback(async () => {
        // Track skip event
        if (currentTrack && userProfile) {
            const listenedDuration = Date.now() - playStartTimeRef.current;
            trackingService.trackSkip(userProfile.uid, currentTrack, listenedDuration);
        }

        if (queue.length > 0) {
            const nextTrack = shuffle
                ? queue[Math.floor(Math.random() * queue.length)]
                : queue[0];

            if (currentTrack) {
                setHistory(prev => [...prev.slice(-49), currentTrack]);
            }
            setQueue(prev => prev.filter(t => t.id !== nextTrack.id));
            await playTrack(nextTrack);
        }
    }, [queue, shuffle, currentTrack, playTrack, userProfile]);

    const previous = useCallback(async () => {
        // If more than 3 seconds into track, restart it
        if (progress > 3000) {
            await seek(0);
            return;
        }

        if (history.length > 0) {
            const prevTrack = history[history.length - 1];

            if (currentTrack) {
                setQueue(prev => [currentTrack, ...prev]);
            }
            setHistory(prev => prev.slice(0, -1));
            await playTrack(prevTrack);
        }
    }, [progress, history, currentTrack, playTrack]);

    const seek = useCallback(async (position: number) => {
        if (isPremium && deviceId && spotifyApiRef.current) {
            await spotifyApiRef.current.seek(position, deviceId);
        } else if (audioRef.current) {
            audioRef.current.currentTime = position / 1000;
        }
        setProgress(position);
    }, [isPremium, deviceId]);

    const setVolume = useCallback((newVolume: number) => {
        setVolumeState(newVolume);
        setIsMuted(newVolume === 0);

        if (playerRef.current) {
            playerRef.current.setVolume(newVolume / 100);
        }
        if (audioRef.current) {
            audioRef.current.volume = newVolume / 100;
        }
    }, []);

    const toggleMute = useCallback(() => {
        if (isMuted) {
            setVolume(50);
        } else {
            setVolume(0);
        }
    }, [isMuted, setVolume]);

    const toggleShuffle = useCallback(() => {
        setShuffle(prev => !prev);
    }, []);

    const setRepeat = useCallback((mode: RepeatMode) => {
        setRepeatState(mode);
    }, []);

    const addToQueue = useCallback((track: SpotifyTrack) => {
        setQueue(prev => [...prev, track]);
    }, []);

    const removeFromQueue = useCallback((index: number) => {
        setQueue(prev => prev.filter((_, i) => i !== index));
    }, []);

    const clearQueue = useCallback(() => {
        setQueue([]);
    }, []);

    // Progress tracking
    useEffect(() => {
        if (isPlaying && !isPremium) {
            progressIntervalRef.current = setInterval(() => {
                if (audioRef.current) {
                    setProgress(audioRef.current.currentTime * 1000);
                }
            }, 1000);
        } else {
            if (progressIntervalRef.current) {
                clearInterval(progressIntervalRef.current);
            }
        }

        return () => {
            if (progressIntervalRef.current) {
                clearInterval(progressIntervalRef.current);
            }
        };
    }, [isPlaying, isPremium]);

    const value: PlayerContextType = {
        currentTrack,
        queue,
        history,
        isPlaying,
        progress,
        duration,
        volume,
        isMuted,
        shuffle,
        repeat,
        deviceId,
        isReady,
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
        addToQueue,
        removeFromQueue,
        clearQueue,
    };

    return (
        <PlayerContext.Provider value={value}>
            {children}
        </PlayerContext.Provider>
    );
}

export function usePlayer() {
    const context = useContext(PlayerContext);
    if (context === undefined) {
        throw new Error('usePlayer must be used within a PlayerProvider');
    }
    return context;
}

// Add Spotify types to window
declare global {
    interface Window {
        onSpotifyWebPlaybackSDKReady: () => void;
        Spotify: {
            Player: new (options: {
                name: string;
                getOAuthToken: (cb: (token: string) => void) => void;
                volume?: number;
            }) => Spotify.Player;
        };
    }

    namespace Spotify {
        interface Player {
            connect: () => Promise<boolean>;
            disconnect: () => void;
            addListener: (event: string, callback: (state: any) => void) => void;
            removeListener: (event: string, callback?: (state: any) => void) => void;
            getCurrentState: () => Promise<any>;
            setVolume: (volume: number) => Promise<void>;
            pause: () => Promise<void>;
            resume: () => Promise<void>;
            togglePlay: () => Promise<void>;
            seek: (position_ms: number) => Promise<void>;
            previousTrack: () => Promise<void>;
            nextTrack: () => Promise<void>;
        }
    }
}

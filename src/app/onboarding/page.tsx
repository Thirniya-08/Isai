'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import {
    TAMIL_GENRES,
    POPULAR_TAMIL_ARTISTS,
    TAMIL_DECADES,
    MOOD_OPTIONS,
    UserPreferences
} from '@/types';
import { Music2, ArrowRight, Check } from 'lucide-react';

export default function OnboardingPage() {
    const router = useRouter();
    const { completeOnboarding, userProfile } = useAuth();

    const [step, setStep] = useState(1);
    const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
    const [selectedArtists, setSelectedArtists] = useState<string[]>([]);
    const [selectedDecades, setSelectedDecades] = useState<string[]>([]);
    const [selectedMoods, setSelectedMoods] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);

    const toggleItem = (item: string, list: string[], setList: (items: string[]) => void) => {
        if (list.includes(item)) {
            setList(list.filter(i => i !== item));
        } else {
            setList([...list, item]);
        }
    };

    const handleComplete = async () => {
        setLoading(true);
        try {
            const preferences: UserPreferences = {
                genres: selectedGenres,
                artists: selectedArtists,
                languages: ['Tamil'], // Default to Tamil
                decades: selectedDecades,
                moods: selectedMoods,
            };
            await completeOnboarding(preferences);
            router.push('/');
        } catch (error) {
            console.error('Error saving preferences:', error);
        } finally {
            setLoading(false);
        }
    };

    const canProceed = () => {
        switch (step) {
            case 1: return selectedGenres.length >= 3;
            case 2: return selectedArtists.length >= 3;
            case 3: return true; // Optional
            case 4: return selectedMoods.length >= 1;
            default: return false;
        }
    };

    return (
        <div className="min-h-screen gradient-bg flex flex-col">
            {/* Header */}
            <header className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Music2 className="w-8 h-8 text-[var(--accent-primary)]" />
                    <span className="text-xl font-bold">Isai</span>
                </div>
                <div className="flex items-center gap-2">
                    {[1, 2, 3, 4].map((s) => (
                        <div
                            key={s}
                            className={`w-8 h-1 rounded-full transition-colors ${s <= step ? 'bg-[var(--accent-primary)]' : 'bg-[var(--background-highlight)]'
                                }`}
                        />
                    ))}
                </div>
            </header>

            {/* Content */}
            <main className="flex-1 flex flex-col items-center justify-center p-6 max-w-4xl mx-auto w-full">
                <div className="w-full fade-in">
                    {/* Step 1: Genres */}
                    {step === 1 && (
                        <>
                            <h1 className="text-3xl font-bold text-center mb-2">
                                Welcome, {userProfile?.displayName}! 🎵
                            </h1>
                            <p className="text-[var(--foreground-muted)] text-center mb-8">
                                Choose at least 3 genres you enjoy
                            </p>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                {TAMIL_GENRES.map((genre) => (
                                    <button
                                        key={genre}
                                        onClick={() => toggleItem(genre, selectedGenres, setSelectedGenres)}
                                        className={`
                      p-4 rounded-xl border-2 transition-all
                      ${selectedGenres.includes(genre)
                                                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-white'
                                                : 'border-[var(--border)] bg-[var(--background-card)] hover:border-[var(--foreground-muted)]'
                                            }
                    `}
                                    >
                                        <span className="font-medium">{genre}</span>
                                        {selectedGenres.includes(genre) && (
                                            <Check className="w-4 h-4 inline ml-2 text-[var(--accent-primary)]" />
                                        )}
                                    </button>
                                ))}
                            </div>
                        </>
                    )}

                    {/* Step 2: Artists */}
                    {step === 2 && (
                        <>
                            <h1 className="text-3xl font-bold text-center mb-2">
                                Choose Your Favorite Artists
                            </h1>
                            <p className="text-[var(--foreground-muted)] text-center mb-8">
                                Select at least 3 artists you love
                            </p>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                {POPULAR_TAMIL_ARTISTS.map((artist) => (
                                    <button
                                        key={artist}
                                        onClick={() => toggleItem(artist, selectedArtists, setSelectedArtists)}
                                        className={`
                      p-4 rounded-xl border-2 transition-all text-left
                      ${selectedArtists.includes(artist)
                                                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-white'
                                                : 'border-[var(--border)] bg-[var(--background-card)] hover:border-[var(--foreground-muted)]'
                                            }
                    `}
                                    >
                                        <span className="font-medium">{artist}</span>
                                        {selectedArtists.includes(artist) && (
                                            <Check className="w-4 h-4 inline ml-2 text-[var(--accent-primary)]" />
                                        )}
                                    </button>
                                ))}
                            </div>
                        </>
                    )}

                    {/* Step 3: Decades */}
                    {step === 3 && (
                        <>
                            <h1 className="text-3xl font-bold text-center mb-2">
                                What Era of Music Do You Enjoy?
                            </h1>
                            <p className="text-[var(--foreground-muted)] text-center mb-8">
                                Select your preferred decades (optional)
                            </p>
                            <div className="flex flex-wrap justify-center gap-3">
                                {TAMIL_DECADES.map((decade) => (
                                    <button
                                        key={decade}
                                        onClick={() => toggleItem(decade, selectedDecades, setSelectedDecades)}
                                        className={`
                      px-6 py-4 rounded-xl border-2 transition-all
                      ${selectedDecades.includes(decade)
                                                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-white'
                                                : 'border-[var(--border)] bg-[var(--background-card)] hover:border-[var(--foreground-muted)]'
                                            }
                    `}
                                    >
                                        <span className="font-medium text-lg">{decade}</span>
                                        {selectedDecades.includes(decade) && (
                                            <Check className="w-4 h-4 inline ml-2 text-[var(--accent-primary)]" />
                                        )}
                                    </button>
                                ))}
                            </div>
                        </>
                    )}

                    {/* Step 4: Moods */}
                    {step === 4 && (
                        <>
                            <h1 className="text-3xl font-bold text-center mb-2">
                                What Moods Do You Listen To?
                            </h1>
                            <p className="text-[var(--foreground-muted)] text-center mb-8">
                                Select your usual listening moods
                            </p>
                            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                                {MOOD_OPTIONS.map((mood) => (
                                    <button
                                        key={mood}
                                        onClick={() => toggleItem(mood, selectedMoods, setSelectedMoods)}
                                        className={`
                      p-4 rounded-xl border-2 transition-all
                      ${selectedMoods.includes(mood)
                                                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-white'
                                                : 'border-[var(--border)] bg-[var(--background-card)] hover:border-[var(--foreground-muted)]'
                                            }
                    `}
                                    >
                                        <span className="font-medium">{mood}</span>
                                        {selectedMoods.includes(mood) && (
                                            <Check className="w-4 h-4 inline ml-2 text-[var(--accent-primary)]" />
                                        )}
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </main>

            {/* Footer Navigation */}
            <footer className="p-6 flex justify-between items-center">
                <button
                    onClick={() => setStep(step - 1)}
                    className={`px-6 py-3 rounded-full font-medium transition-colors ${step === 1
                            ? 'invisible'
                            : 'text-[var(--foreground-muted)] hover:text-white'
                        }`}
                >
                    Back
                </button>

                <div className="text-sm text-[var(--foreground-muted)]">
                    {step === 1 && `${selectedGenres.length}/3 minimum`}
                    {step === 2 && `${selectedArtists.length}/3 minimum`}
                    {step === 3 && 'Optional'}
                    {step === 4 && `${selectedMoods.length} selected`}
                </div>

                {step < 4 ? (
                    <button
                        onClick={() => setStep(step + 1)}
                        disabled={!canProceed()}
                        className="flex items-center gap-2 px-6 py-3 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-black font-medium rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Continue
                        <ArrowRight className="w-4 h-4" />
                    </button>
                ) : (
                    <button
                        onClick={handleComplete}
                        disabled={!canProceed() || loading}
                        className="flex items-center gap-2 px-8 py-3 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-black font-bold rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? 'Saving...' : 'Start Listening'}
                        <ArrowRight className="w-5 h-5" />
                    </button>
                )}
            </footer>
        </div>
    );
}

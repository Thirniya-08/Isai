'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { collection, getDocs, query, orderBy, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { uploadFile, getArtists, getGenres, getMoods } from '@/lib/admin';
import { AdminSong, Artist, Genre, Mood } from '@/types/admin';
import {
    Music,
    Plus,
    Search,
    Edit2,
    Trash2,
    Upload,
    X,
    Check,
    Loader2,
    Play,
    Pause,
    Image as ImageIcon
} from 'lucide-react';

export default function SongsManagementPage() {
    const searchParams = useSearchParams();
    const [songs, setSongs] = useState<AdminSong[]>([]);
    const [artists, setArtists] = useState<Artist[]>([]);
    const [genres, setGenres] = useState<Genre[]>([]);
    const [moods, setMoods] = useState<Mood[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingSong, setEditingSong] = useState<AdminSong | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [uploadProgress, setUploadProgress] = useState<{ audio: number; artwork: number }>({ audio: 0, artwork: 0 });

    // Form state
    const [formData, setFormData] = useState({
        title: '',
        artistId: '',
        artistName: '',
        description: '',
        lyricist: '',
        genreIds: [] as string[],
        mood: '',
        language: 'Tamil',
        duration: 0,
        releaseDate: '',
    });
    const [audioFile, setAudioFile] = useState<File | null>(null);
    const [artworkFile, setArtworkFile] = useState<File | null>(null);
    const [artworkPreview, setArtworkPreview] = useState<string | null>(null);

    const audioInputRef = useRef<HTMLInputElement>(null);
    const artworkInputRef = useRef<HTMLInputElement>(null);
    const audioPreviewRef = useRef<HTMLAudioElement>(null);

    // Load data
    useEffect(() => {
        const loadData = async () => {
            try {
                // Load songs
                const songsQuery = query(collection(db, 'songs'), orderBy('createdAt', 'desc'));
                const songsSnap = await getDocs(songsQuery);
                const songsData = songsSnap.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                    createdAt: doc.data().createdAt?.toDate() || new Date(),
                    updatedAt: doc.data().updatedAt?.toDate() || new Date(),
                })) as AdminSong[];
                setSongs(songsData);

                // Load artists
                const artistsData = await getArtists();
                setArtists(artistsData);

                // Load genres
                const genresData = await getGenres();
                setGenres(genresData);

                // Load moods
                const moodsData = await getMoods();
                setMoods(moodsData);

            } catch (error) {
                console.error('Error loading data:', error);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    // Check for ?action=new
    useEffect(() => {
        if (searchParams.get('action') === 'new') {
            setIsModalOpen(true);
        }
    }, [searchParams]);

    // Handle audio file selection and duration detection
    const handleAudioSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setAudioFile(file);

        // Get duration from audio file
        const audio = new Audio();
        audio.src = URL.createObjectURL(file);
        audio.onloadedmetadata = () => {
            setFormData(prev => ({ ...prev, duration: Math.round(audio.duration) }));
            URL.revokeObjectURL(audio.src);
        };
    };

    // Handle artwork file selection
    const handleArtworkSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setArtworkFile(file);
        setArtworkPreview(URL.createObjectURL(file));
    };

    // Handle form submission
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.title || !formData.artistId) return;

        setIsSubmitting(true);
        try {
            let audioUrl = editingSong?.audioUrl || '';
            let artworkUrl = editingSong?.artworkUrl || null;

            // Upload audio file
            if (audioFile) {
                const audioPath = `songs/audio/${Date.now()}_${audioFile.name}`;
                audioUrl = await uploadFile(audioFile, audioPath, (progress) => {
                    setUploadProgress(prev => ({ ...prev, audio: progress }));
                });
            }

            // Upload artwork
            if (artworkFile) {
                const artPath = `songs/artwork/${Date.now()}_${artworkFile.name}`;
                artworkUrl = await uploadFile(artworkFile, artPath, (progress) => {
                    setUploadProgress(prev => ({ ...prev, artwork: progress }));
                });
            }

            // Find artist name
            const selectedArtist = artists.find(a => a.id === formData.artistId);
            const artistName = selectedArtist?.name || formData.artistName;

            // Get genre names for display
            const genreNames = genres
                .filter(g => formData.genreIds.includes(g.id))
                .map(g => g.name);

            const songData = {
                title: formData.title,
                artistId: formData.artistId,
                artistName,
                description: formData.description,
                lyricist: formData.lyricist,
                genreIds: formData.genreIds,
                genreNames,
                mood: formData.mood,
                language: formData.language,
                duration: formData.duration,
                releaseDate: formData.releaseDate,
                audioUrl,
                artworkUrl,
                isActive: true,
            };

            if (editingSong) {
                // Update existing song
                await updateDoc(doc(db, 'songs', editingSong.id), {
                    ...songData,
                    updatedAt: serverTimestamp(),
                });
                setSongs(prev => prev.map(s => s.id === editingSong.id ? { ...s, ...songData, updatedAt: new Date() } : s));
            } else {
                // Create new song
                const docRef = await addDoc(collection(db, 'songs'), {
                    ...songData,
                    plays: 0,
                    likes: 0,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                });
                setSongs(prev => [{
                    id: docRef.id,
                    ...songData,
                    plays: 0,
                    likes: 0,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                }, ...prev]);
            }

            // Reset form and close modal
            resetForm();
            setIsModalOpen(false);

        } catch (error) {
            console.error('Error saving song:', error);
            alert('Failed to save song. Please try again.');
        } finally {
            setIsSubmitting(false);
            setUploadProgress({ audio: 0, artwork: 0 });
        }
    };

    // Delete song
    const handleDelete = async (songId: string) => {
        if (!confirm('Are you sure you want to delete this song?')) return;

        try {
            await deleteDoc(doc(db, 'songs', songId));
            setSongs(prev => prev.filter(s => s.id !== songId));
        } catch (error) {
            console.error('Error deleting song:', error);
            alert('Failed to delete song');
        }
    };

    // Edit song
    const handleEdit = (song: AdminSong) => {
        setEditingSong(song);
        setFormData({
            title: song.title,
            artistId: song.artistId,
            artistName: song.artistName,
            description: song.description || '',
            lyricist: song.lyricist || '',
            genreIds: song.genreIds || [],
            mood: song.mood || '',
            language: song.language || 'Tamil',
            duration: song.duration || 0,
            releaseDate: song.releaseDate || '',
        });
        setArtworkPreview(song.artworkUrl);
        setIsModalOpen(true);
    };

    // Reset form
    const resetForm = () => {
        setFormData({
            title: '',
            artistId: '',
            artistName: '',
            description: '',
            lyricist: '',
            genreIds: [],
            mood: '',
            language: 'Tamil',
            duration: 0,
            releaseDate: '',
        });
        setAudioFile(null);
        setArtworkFile(null);
        setArtworkPreview(null);
        setEditingSong(null);
    };

    // Filter songs
    const filteredSongs = songs.filter(song =>
        song.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        song.artistName?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Format duration
    const formatDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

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
                    <h1 className="text-3xl font-bold text-white">Songs</h1>
                    <p className="text-gray-400 mt-1">Manage your music library</p>
                </div>
                <button
                    onClick={() => {
                        resetForm();
                        setIsModalOpen(true);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors"
                >
                    <Plus className="w-5 h-5" />
                    Add Song
                </button>
            </div>

            {/* Search */}
            <div className="relative max-w-md mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search songs..."
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-lg py-2 pl-10 pr-4 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                />
            </div>

            {/* Songs Table */}
            <div className="bg-[#1a1a1a] rounded-xl border border-gray-800 overflow-hidden">
                <table className="w-full">
                    <thead>
                        <tr className="border-b border-gray-800">
                            <th className="text-left p-4 text-gray-400 font-medium">Song</th>
                            <th className="text-left p-4 text-gray-400 font-medium hidden md:table-cell">Artist</th>
                            <th className="text-left p-4 text-gray-400 font-medium hidden lg:table-cell">Duration</th>
                            <th className="text-left p-4 text-gray-400 font-medium hidden lg:table-cell">Plays</th>
                            <th className="text-left p-4 text-gray-400 font-medium">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredSongs.length > 0 ? (
                            filteredSongs.map((song) => (
                                <tr key={song.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                                    <td className="p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center overflow-hidden">
                                                {song.artworkUrl ? (
                                                    <img src={song.artworkUrl} alt={song.title} className="w-full h-full object-cover" />
                                                ) : (
                                                    <Music className="w-5 h-5 text-white" />
                                                )}
                                            </div>
                                            <div>
                                                <p className="font-medium text-white">{song.title}</p>
                                                <p className="text-sm text-gray-400 md:hidden">{song.artistName}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-4 text-gray-300 hidden md:table-cell">{song.artistName}</td>
                                    <td className="p-4 text-gray-400 hidden lg:table-cell">{formatDuration(song.duration)}</td>
                                    <td className="p-4 text-gray-400 hidden lg:table-cell">{song.plays?.toLocaleString() || 0}</td>
                                    <td className="p-4">
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => handleEdit(song)}
                                                className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(song.id)}
                                                className="p-2 text-gray-400 hover:text-red-400 hover:bg-gray-700 rounded-lg transition-colors"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={5} className="p-8 text-center text-gray-400">
                                    <Music className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                    <p>No songs found</p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Add/Edit Song Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/70" onClick={() => !isSubmitting && setIsModalOpen(false)} />
                    <div className="relative bg-[#1a1a1a] rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-[#1a1a1a] border-b border-gray-800 p-4 flex items-center justify-between z-10">
                            <h2 className="text-xl font-bold text-white">
                                {editingSong ? 'Edit Song' : 'Add New Song'}
                            </h2>
                            <button
                                onClick={() => !isSubmitting && setIsModalOpen(false)}
                                className="p-2 text-gray-400 hover:text-white"
                                disabled={isSubmitting}
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-6">
                            {/* File Uploads */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Audio Upload */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Audio File {!editingSong && <span className="text-red-400">*</span>}
                                    </label>
                                    <input
                                        ref={audioInputRef}
                                        type="file"
                                        accept="audio/*"
                                        onChange={handleAudioSelect}
                                        className="hidden"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => audioInputRef.current?.click()}
                                        className="w-full p-4 border-2 border-dashed border-gray-700 rounded-lg hover:border-purple-500 transition-colors text-center"
                                    >
                                        {audioFile ? (
                                            <div className="flex items-center justify-center gap-2 text-green-400">
                                                <Check className="w-5 h-5" />
                                                <span className="truncate">{audioFile.name}</span>
                                            </div>
                                        ) : (
                                            <div className="text-gray-400">
                                                <Upload className="w-8 h-8 mx-auto mb-2" />
                                                <p>Click to upload audio</p>
                                            </div>
                                        )}
                                    </button>
                                    {uploadProgress.audio > 0 && uploadProgress.audio < 100 && (
                                        <div className="mt-2 h-2 bg-gray-700 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-purple-500 transition-all"
                                                style={{ width: `${uploadProgress.audio}%` }}
                                            />
                                        </div>
                                    )}
                                </div>

                                {/* Artwork Upload */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">Album Artwork</label>
                                    <input
                                        ref={artworkInputRef}
                                        type="file"
                                        accept="image/*"
                                        onChange={handleArtworkSelect}
                                        className="hidden"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => artworkInputRef.current?.click()}
                                        className="w-full p-4 border-2 border-dashed border-gray-700 rounded-lg hover:border-purple-500 transition-colors text-center aspect-square max-h-40 overflow-hidden"
                                    >
                                        {artworkPreview ? (
                                            <img src={artworkPreview} alt="Artwork" className="w-full h-full object-cover rounded" />
                                        ) : (
                                            <div className="text-gray-400">
                                                <ImageIcon className="w-8 h-8 mx-auto mb-2" />
                                                <p>Upload artwork</p>
                                            </div>
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* Title */}
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                    Title <span className="text-red-400">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    className="w-full bg-[#111] border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-purple-500"
                                    required
                                />
                            </div>

                            {/* Description */}
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                    Description
                                </label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    rows={3}
                                    placeholder="Brief description about the song..."
                                    className="w-full bg-[#111] border border-gray-700 rounded-lg p-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 resize-none"
                                />
                            </div>

                            {/* Artist & Lyricist */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Artist */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Singer <span className="text-red-400">*</span>
                                    </label>
                                    <select
                                        value={formData.artistId}
                                        onChange={(e) => setFormData({ ...formData, artistId: e.target.value })}
                                        className="w-full bg-[#111] border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-purple-500"
                                        required
                                    >
                                        <option value="">Select singer</option>
                                        {artists.map(artist => (
                                            <option key={artist.id} value={artist.id}>{artist.name}</option>
                                        ))}
                                    </select>
                                    {artists.length === 0 && (
                                        <p className="mt-1 text-sm text-yellow-400">No artists yet. Add artists first.</p>
                                    )}
                                </div>

                                {/* Lyricist */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Lyricist
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.lyricist}
                                        onChange={(e) => setFormData({ ...formData, lyricist: e.target.value })}
                                        placeholder="Enter lyricist name"
                                        className="w-full bg-[#111] border border-gray-700 rounded-lg p-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                                    />
                                </div>
                            </div>

                            {/* Genre & Mood */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">Genres</label>
                                    <div className="flex flex-wrap gap-2 p-3 bg-[#111] border border-gray-700 rounded-lg min-h-[48px]">
                                        {genres.map(genre => (
                                            <label key={genre.id} className="flex items-center gap-1 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={formData.genreIds.includes(genre.id)}
                                                    onChange={(e) => {
                                                        if (e.target.checked) {
                                                            setFormData({ ...formData, genreIds: [...formData.genreIds, genre.id] });
                                                        } else {
                                                            setFormData({ ...formData, genreIds: formData.genreIds.filter(id => id !== genre.id) });
                                                        }
                                                    }}
                                                    className="rounded bg-gray-700 border-gray-600 text-purple-500 focus:ring-purple-500"
                                                />
                                                <span className="text-sm text-gray-300">{genre.name}</span>
                                            </label>
                                        ))}
                                        {genres.length === 0 && (
                                            <span className="text-sm text-gray-500">No genres yet</span>
                                        )}
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">Mood</label>
                                    <select
                                        value={formData.mood}
                                        onChange={(e) => setFormData({ ...formData, mood: e.target.value })}
                                        className="w-full bg-[#111] border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-purple-500"
                                    >
                                        <option value="">Select mood</option>
                                        {moods.map(mood => (
                                            <option key={mood.id} value={mood.name}>{mood.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Language & Duration */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">Language</label>
                                    <select
                                        value={formData.language}
                                        onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                                        className="w-full bg-[#111] border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-purple-500"
                                    >
                                        <option value="Tamil">Tamil</option>
                                        <option value="English">English</option>
                                        <option value="Hindi">Hindi</option>
                                        <option value="Telugu">Telugu</option>
                                        <option value="Malayalam">Malayalam</option>
                                        <option value="Kannada">Kannada</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Duration: {formatDuration(formData.duration)}
                                    </label>
                                    <input
                                        type="range"
                                        min="0"
                                        max="600"
                                        value={formData.duration}
                                        onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) })}
                                        className="w-full accent-purple-500"
                                    />
                                </div>
                            </div>

                            {/* Release Date */}
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Release Date</label>
                                <input
                                    type="date"
                                    value={formData.releaseDate}
                                    onChange={(e) => setFormData({ ...formData, releaseDate: e.target.value })}
                                    className="w-full bg-[#111] border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-purple-500"
                                />
                            </div>

                            {/* Submit */}
                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                                    disabled={isSubmitting}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting || (!editingSong && !audioFile)}
                                    className="flex items-center gap-2 px-6 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                                    {editingSong ? 'Update Song' : 'Add Song'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

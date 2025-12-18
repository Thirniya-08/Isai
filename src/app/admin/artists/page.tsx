'use client';

import { useState, useEffect, useRef } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { uploadFile } from '@/lib/admin';
import { Artist } from '@/types/admin';
import {
    Users,
    Plus,
    Search,
    Edit2,
    Trash2,
    X,
    Loader2,
    Image as ImageIcon,
    Check,
    Music
} from 'lucide-react';

export default function ArtistsManagementPage() {
    const [artists, setArtists] = useState<Artist[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingArtist, setEditingArtist] = useState<Artist | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form state
    const [formData, setFormData] = useState({
        name: '',
        bio: '',
        genres: [] as string[],
        isVerified: false,
    });
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);

    const imageInputRef = useRef<HTMLInputElement>(null);

    // Available genres
    const availableGenres = [
        'Film Songs', 'Devotional', 'Folk', 'Classical', 'Indie',
        'Hip Hop', 'Rock', 'Pop', 'Romantic', 'Melody'
    ];

    // Load artists
    useEffect(() => {
        const loadArtists = async () => {
            try {
                const artistsSnap = await getDocs(collection(db, 'artists'));
                const artistsData = artistsSnap.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                    createdAt: doc.data().createdAt?.toDate() || new Date(),
                    updatedAt: doc.data().updatedAt?.toDate() || new Date(),
                })) as Artist[];
                setArtists(artistsData);
            } catch (error) {
                console.error('Error loading artists:', error);
            } finally {
                setLoading(false);
            }
        };

        loadArtists();
    }, []);

    // Handle image selection
    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
    };

    // Handle form submission
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.name) return;

        setIsSubmitting(true);
        try {
            let imageUrl = editingArtist?.imageUrl || null;

            // Upload image
            if (imageFile) {
                const imagePath = `artists/${Date.now()}_${imageFile.name}`;
                imageUrl = await uploadFile(imageFile, imagePath);
            }

            const artistData = {
                name: formData.name,
                bio: formData.bio,
                genres: formData.genres,
                isVerified: formData.isVerified,
                imageUrl,
            };

            if (editingArtist) {
                // Update existing artist
                await updateDoc(doc(db, 'artists', editingArtist.id), {
                    ...artistData,
                    updatedAt: serverTimestamp(),
                });
                setArtists(prev => prev.map(a => a.id === editingArtist.id ? { ...a, ...artistData, updatedAt: new Date() } : a));
            } else {
                // Create new artist
                const docRef = await addDoc(collection(db, 'artists'), {
                    ...artistData,
                    songCount: 0,
                    totalPlays: 0,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                });
                setArtists(prev => [{
                    id: docRef.id,
                    ...artistData,
                    songCount: 0,
                    totalPlays: 0,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                }, ...prev]);
            }

            resetForm();
            setIsModalOpen(false);
        } catch (error) {
            console.error('Error saving artist:', error);
            alert('Failed to save artist');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Delete artist
    const handleDelete = async (artistId: string) => {
        if (!confirm('Are you sure you want to delete this artist?')) return;

        try {
            await deleteDoc(doc(db, 'artists', artistId));
            setArtists(prev => prev.filter(a => a.id !== artistId));
        } catch (error) {
            console.error('Error deleting artist:', error);
            alert('Failed to delete artist');
        }
    };

    // Edit artist
    const handleEdit = (artist: Artist) => {
        setEditingArtist(artist);
        setFormData({
            name: artist.name,
            bio: artist.bio || '',
            genres: artist.genres || [],
            isVerified: artist.isVerified || false,
        });
        setImagePreview(artist.imageUrl);
        setIsModalOpen(true);
    };

    // Reset form
    const resetForm = () => {
        setFormData({
            name: '',
            bio: '',
            genres: [],
            isVerified: false,
        });
        setImageFile(null);
        setImagePreview(null);
        setEditingArtist(null);
    };

    // Filter artists
    const filteredArtists = artists.filter(artist =>
        artist.name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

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
                    <h1 className="text-3xl font-bold text-white">Artists</h1>
                    <p className="text-gray-400 mt-1">Manage artists and their profiles</p>
                </div>
                <button
                    onClick={() => {
                        resetForm();
                        setIsModalOpen(true);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors"
                >
                    <Plus className="w-5 h-5" />
                    Add Artist
                </button>
            </div>

            {/* Search */}
            <div className="relative max-w-md mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search artists..."
                    className="w-full bg-[#1a1a1a] border border-gray-700 rounded-lg py-2 pl-10 pr-4 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                />
            </div>

            {/* Artists Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {filteredArtists.length > 0 ? (
                    filteredArtists.map((artist) => (
                        <div
                            key={artist.id}
                            className="bg-[#1a1a1a] rounded-xl p-4 border border-gray-800 hover:border-gray-700 transition-colors group"
                        >
                            <div className="relative mb-4">
                                <div className="w-full aspect-square rounded-full bg-gradient-to-br from-purple-500 to-pink-500 overflow-hidden">
                                    {artist.imageUrl ? (
                                        <img src={artist.imageUrl} alt={artist.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <Users className="w-12 h-12 text-white/50" />
                                        </div>
                                    )}
                                </div>
                                {artist.isVerified && (
                                    <div className="absolute bottom-2 right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                                        <Check className="w-4 h-4 text-white" />
                                    </div>
                                )}
                            </div>
                            <h3 className="font-bold text-white text-center mb-1">{artist.name}</h3>
                            <p className="text-sm text-gray-400 text-center mb-3">
                                {artist.songCount || 0} songs • {(artist.totalPlays || 0).toLocaleString()} plays
                            </p>
                            <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                    onClick={() => handleEdit(artist)}
                                    className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                                >
                                    <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => handleDelete(artist.id)}
                                    className="p-2 text-gray-400 hover:text-red-400 hover:bg-gray-700 rounded-lg transition-colors"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="col-span-full text-center py-12 text-gray-400">
                        <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p>No artists found</p>
                    </div>
                )}
            </div>

            {/* Add/Edit Artist Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/70" onClick={() => !isSubmitting && setIsModalOpen(false)} />
                    <div className="relative bg-[#1a1a1a] rounded-xl shadow-xl max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-[#1a1a1a] border-b border-gray-800 p-4 flex items-center justify-between z-10">
                            <h2 className="text-xl font-bold text-white">
                                {editingArtist ? 'Edit Artist' : 'Add New Artist'}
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
                            {/* Image Upload */}
                            <div className="flex justify-center">
                                <input
                                    ref={imageInputRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageSelect}
                                    className="hidden"
                                />
                                <button
                                    type="button"
                                    onClick={() => imageInputRef.current?.click()}
                                    className="w-32 h-32 rounded-full border-2 border-dashed border-gray-700 hover:border-purple-500 transition-colors overflow-hidden"
                                >
                                    {imagePreview ? (
                                        <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                                            <ImageIcon className="w-8 h-8 mb-1" />
                                            <span className="text-xs">Add Photo</span>
                                        </div>
                                    )}
                                </button>
                            </div>

                            {/* Name */}
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                    Name <span className="text-red-400">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full bg-[#111] border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-purple-500"
                                    required
                                />
                            </div>

                            {/* Bio */}
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Bio</label>
                                <textarea
                                    value={formData.bio}
                                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                                    rows={3}
                                    className="w-full bg-[#111] border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-purple-500 resize-none"
                                />
                            </div>

                            {/* Genres */}
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Genres</label>
                                <div className="flex flex-wrap gap-2">
                                    {availableGenres.map(genre => (
                                        <label
                                            key={genre}
                                            className={`
                                                px-3 py-1 rounded-full cursor-pointer text-sm transition-colors
                                                ${formData.genres.includes(genre)
                                                    ? 'bg-purple-500 text-white'
                                                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'}
                                            `}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={formData.genres.includes(genre)}
                                                onChange={(e) => {
                                                    if (e.target.checked) {
                                                        setFormData({ ...formData, genres: [...formData.genres, genre] });
                                                    } else {
                                                        setFormData({ ...formData, genres: formData.genres.filter(g => g !== genre) });
                                                    }
                                                }}
                                                className="sr-only"
                                            />
                                            {genre}
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* Verified */}
                            <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.isVerified}
                                    onChange={(e) => setFormData({ ...formData, isVerified: e.target.checked })}
                                    className="w-5 h-5 rounded bg-gray-700 border-gray-600 text-purple-500 focus:ring-purple-500"
                                />
                                <span className="text-gray-300">Verified Artist</span>
                            </label>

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
                                    disabled={isSubmitting}
                                    className="flex items-center gap-2 px-6 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors disabled:opacity-50"
                                >
                                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                                    {editingArtist ? 'Update Artist' : 'Add Artist'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

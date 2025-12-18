'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Genre, Mood } from '@/types/admin';
import {
    Tags,
    Plus,
    Edit2,
    Trash2,
    X,
    Loader2,
    Smile,
    Hash
} from 'lucide-react';

export default function GenresManagementPage() {
    const [genres, setGenres] = useState<Genre[]>([]);
    const [moods, setMoods] = useState<Mood[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'genres' | 'moods'>('genres');

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalType, setModalType] = useState<'genre' | 'mood'>('genre');
    const [editingItem, setEditingItem] = useState<Genre | Mood | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form state
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        color: '#8B5CF6',
        iconName: 'Music',
    });

    // Color presets
    const colorPresets = [
        '#EF4444', '#F97316', '#EAB308', '#22C55E',
        '#14B8A6', '#3B82F6', '#8B5CF6', '#EC4899'
    ];

    // Load data
    useEffect(() => {
        const loadData = async () => {
            try {
                const [genresSnap, moodsSnap] = await Promise.all([
                    getDocs(collection(db, 'genres')),
                    getDocs(collection(db, 'moods'))
                ]);

                setGenres(genresSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Genre[]);
                setMoods(moodsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Mood[]);
            } catch (error) {
                console.error('Error loading data:', error);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    // Handle form submission
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.name) return;

        setIsSubmitting(true);
        try {
            if (modalType === 'genre') {
                const genreData = {
                    name: formData.name,
                    description: formData.description,
                    color: formData.color,
                    iconName: formData.iconName,
                    isActive: true,
                };

                if (editingItem) {
                    await updateDoc(doc(db, 'genres', editingItem.id), genreData);
                    setGenres(prev => prev.map(g => g.id === editingItem.id ? { ...g, ...genreData } : g));
                } else {
                    const docRef = await addDoc(collection(db, 'genres'), { ...genreData, songCount: 0 });
                    setGenres(prev => [...prev, { id: docRef.id, ...genreData, songCount: 0 }]);
                }
            } else {
                const moodData = {
                    name: formData.name,
                    color: formData.color,
                };

                if (editingItem) {
                    await updateDoc(doc(db, 'moods', editingItem.id), moodData);
                    setMoods(prev => prev.map(m => m.id === editingItem.id ? { ...m, ...moodData } : m));
                } else {
                    const docRef = await addDoc(collection(db, 'moods'), { ...moodData, songCount: 0 });
                    setMoods(prev => [...prev, { id: docRef.id, ...moodData, songCount: 0 }]);
                }
            }

            resetForm();
            setIsModalOpen(false);
        } catch (error) {
            console.error('Error saving:', error);
            alert('Failed to save');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Delete item
    const handleDelete = async (type: 'genre' | 'mood', id: string) => {
        if (!confirm(`Are you sure you want to delete this ${type}?`)) return;

        try {
            await deleteDoc(doc(db, type === 'genre' ? 'genres' : 'moods', id));
            if (type === 'genre') {
                setGenres(prev => prev.filter(g => g.id !== id));
            } else {
                setMoods(prev => prev.filter(m => m.id !== id));
            }
        } catch (error) {
            console.error('Error deleting:', error);
            alert('Failed to delete');
        }
    };

    // Edit item
    const handleEdit = (type: 'genre' | 'mood', item: Genre | Mood) => {
        setModalType(type);
        setEditingItem(item);
        setFormData({
            name: item.name,
            description: (item as Genre).description || '',
            color: item.color || '#8B5CF6',
            iconName: (item as Genre).iconName || 'Music',
        });
        setIsModalOpen(true);
    };

    // Open add modal
    const openAddModal = (type: 'genre' | 'mood') => {
        resetForm();
        setModalType(type);
        setIsModalOpen(true);
    };

    // Reset form
    const resetForm = () => {
        setFormData({
            name: '',
            description: '',
            color: '#8B5CF6',
            iconName: 'Music',
        });
        setEditingItem(null);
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
                    <h1 className="text-3xl font-bold text-white">Genres & Moods</h1>
                    <p className="text-gray-400 mt-1">Organize your music library</p>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-4 mb-8">
                <button
                    onClick={() => setActiveTab('genres')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${activeTab === 'genres'
                            ? 'bg-purple-500 text-white'
                            : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                        }`}
                >
                    <Hash className="w-5 h-5" />
                    Genres ({genres.length})
                </button>
                <button
                    onClick={() => setActiveTab('moods')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${activeTab === 'moods'
                            ? 'bg-purple-500 text-white'
                            : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                        }`}
                >
                    <Smile className="w-5 h-5" />
                    Moods ({moods.length})
                </button>
            </div>

            {/* Genres Tab */}
            {activeTab === 'genres' && (
                <div>
                    <div className="flex justify-end mb-4">
                        <button
                            onClick={() => openAddModal('genre')}
                            className="flex items-center gap-2 px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors"
                        >
                            <Plus className="w-5 h-5" />
                            Add Genre
                        </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {genres.map((genre) => (
                            <div
                                key={genre.id}
                                className="p-4 rounded-xl group"
                                style={{ backgroundColor: `${genre.color}20` }}
                            >
                                <div
                                    className="w-12 h-12 rounded-lg mb-3 flex items-center justify-center"
                                    style={{ backgroundColor: genre.color }}
                                >
                                    <Tags className="w-6 h-6 text-white" />
                                </div>
                                <h3 className="font-bold text-white mb-1">{genre.name}</h3>
                                <p className="text-sm text-gray-400 mb-2 line-clamp-2">{genre.description || 'No description'}</p>
                                <p className="text-xs text-gray-500">{genre.songCount || 0} songs</p>
                                <div className="flex items-center gap-2 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={() => handleEdit('genre', genre)}
                                        className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-lg transition-colors"
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => handleDelete('genre', genre.id)}
                                        className="p-2 text-gray-400 hover:text-red-400 hover:bg-gray-700/50 rounded-lg transition-colors"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                        {genres.length === 0 && (
                            <div className="col-span-full text-center py-12 text-gray-400">
                                <Tags className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                <p>No genres yet</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Moods Tab */}
            {activeTab === 'moods' && (
                <div>
                    <div className="flex justify-end mb-4">
                        <button
                            onClick={() => openAddModal('mood')}
                            className="flex items-center gap-2 px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors"
                        >
                            <Plus className="w-5 h-5" />
                            Add Mood
                        </button>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        {moods.map((mood) => (
                            <div
                                key={mood.id}
                                className="flex items-center gap-3 px-4 py-3 rounded-full group"
                                style={{ backgroundColor: `${mood.color}30` }}
                            >
                                <div
                                    className="w-3 h-3 rounded-full"
                                    style={{ backgroundColor: mood.color }}
                                />
                                <span className="text-white font-medium">{mood.name}</span>
                                <span className="text-gray-400 text-sm">({mood.songCount || 0})</span>
                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={() => handleEdit('mood', mood)}
                                        className="p-1 text-gray-400 hover:text-white transition-colors"
                                    >
                                        <Edit2 className="w-3 h-3" />
                                    </button>
                                    <button
                                        onClick={() => handleDelete('mood', mood.id)}
                                        className="p-1 text-gray-400 hover:text-red-400 transition-colors"
                                    >
                                        <Trash2 className="w-3 h-3" />
                                    </button>
                                </div>
                            </div>
                        ))}
                        {moods.length === 0 && (
                            <div className="w-full text-center py-12 text-gray-400">
                                <Smile className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                <p>No moods yet</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Add/Edit Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/70" onClick={() => !isSubmitting && setIsModalOpen(false)} />
                    <div className="relative bg-[#1a1a1a] rounded-xl shadow-xl max-w-md w-full mx-4">
                        <div className="border-b border-gray-800 p-4 flex items-center justify-between">
                            <h2 className="text-xl font-bold text-white">
                                {editingItem ? 'Edit' : 'Add'} {modalType === 'genre' ? 'Genre' : 'Mood'}
                            </h2>
                            <button
                                onClick={() => !isSubmitting && setIsModalOpen(false)}
                                className="p-2 text-gray-400 hover:text-white"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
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

                            {/* Description (only for genres) */}
                            {modalType === 'genre' && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
                                    <textarea
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        rows={2}
                                        className="w-full bg-[#111] border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-purple-500 resize-none"
                                    />
                                </div>
                            )}

                            {/* Color */}
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Color</label>
                                <div className="flex items-center gap-3">
                                    <div className="flex gap-2">
                                        {colorPresets.map(color => (
                                            <button
                                                key={color}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, color })}
                                                className={`w-8 h-8 rounded-full ${formData.color === color ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1a1a1a]' : ''}`}
                                                style={{ backgroundColor: color }}
                                            />
                                        ))}
                                    </div>
                                    <input
                                        type="color"
                                        value={formData.color}
                                        onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                                        className="w-8 h-8 rounded cursor-pointer"
                                    />
                                </div>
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
                                    disabled={isSubmitting}
                                    className="flex items-center gap-2 px-6 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors disabled:opacity-50"
                                >
                                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                                    Save
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

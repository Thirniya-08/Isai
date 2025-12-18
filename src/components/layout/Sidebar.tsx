'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    Home,
    Search,
    Library,
    PlusCircle,
    Heart,
    Clock,
    Music2,
    User,
    LogOut,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useState } from 'react';

const mainNavItems = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/search', label: 'Search', icon: Search },
    { href: '/library', label: 'Your Library', icon: Library },
];

const libraryItems = [
    { href: '/create-playlist', label: 'Create Playlist', icon: PlusCircle },
    { href: '/liked', label: 'Liked Songs', icon: Heart },
    { href: '/history', label: 'Listening History', icon: Clock },
];

export function Sidebar() {
    const pathname = usePathname();
    const { userProfile, signOut } = useAuth();
    const [isCollapsed, setIsCollapsed] = useState(false);

    const isActive = (href: string) => {
        if (href === '/') return pathname === '/';
        return pathname.startsWith(href);
    };

    return (
        <aside
            className={`
        fixed left-0 top-0 h-full z-40
        bg-[var(--sidebar-background)]
        flex flex-col
        sidebar-transition
        ${isCollapsed ? 'w-20' : 'w-64'}
      `}
        >
            {/* Logo */}
            <div className="p-6 flex items-center justify-between">
                {!isCollapsed && (
                    <Link href="/" className="flex items-center gap-2">
                        <Music2 className="w-8 h-8 text-[var(--accent-primary)]" />
                        <span className="text-xl font-bold">Isai</span>
                    </Link>
                )}
                {isCollapsed && (
                    <Music2 className="w-8 h-8 text-[var(--accent-primary)] mx-auto" />
                )}
                <button
                    onClick={() => setIsCollapsed(!isCollapsed)}
                    className="p-2 rounded-full hover:bg-[var(--sidebar-item-hover)] transition-colors hidden lg:block"
                >
                    {isCollapsed ? (
                        <ChevronRight className="w-4 h-4" />
                    ) : (
                        <ChevronLeft className="w-4 h-4" />
                    )}
                </button>
            </div>

            {/* Main Navigation */}
            <nav className="px-3 space-y-1">
                {mainNavItems.map((item) => {
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`
                flex items-center gap-4 px-4 py-3 rounded-lg
                transition-all duration-200
                ${isActive(item.href)
                                    ? 'bg-[var(--background-highlight)] text-white'
                                    : 'text-[var(--foreground-muted)] hover:text-white hover:bg-[var(--sidebar-item-hover)]'
                                }
              `}
                        >
                            <Icon className="w-6 h-6 flex-shrink-0" />
                            {!isCollapsed && (
                                <span className="font-medium">{item.label}</span>
                            )}
                        </Link>
                    );
                })}
            </nav>

            {/* Divider */}
            <div className="mx-6 my-4 border-t border-[var(--border)]" />

            {/* Library */}
            <nav className="px-3 space-y-1 flex-1 overflow-y-auto">
                {libraryItems.map((item) => {
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`
                flex items-center gap-4 px-4 py-3 rounded-lg
                transition-all duration-200
                ${isActive(item.href)
                                    ? 'bg-[var(--background-highlight)] text-white'
                                    : 'text-[var(--foreground-muted)] hover:text-white hover:bg-[var(--sidebar-item-hover)]'
                                }
              `}
                        >
                            <Icon className={`w-6 h-6 flex-shrink-0 ${item.href === '/liked' ? 'text-[var(--accent-primary)]' : ''}`} />
                            {!isCollapsed && (
                                <span className="font-medium">{item.label}</span>
                            )}
                        </Link>
                    );
                })}
            </nav>

            {/* User Profile Section */}
            <div className="p-4 border-t border-[var(--border)]">
                {userProfile && (
                    <div className={`flex items-center gap-3 ${isCollapsed ? 'justify-center' : ''}`}>
                        <Link
                            href="/profile"
                            className="flex items-center gap-3 hover:bg-[var(--sidebar-item-hover)] p-2 rounded-lg transition-colors flex-1"
                        >
                            {userProfile.photoURL ? (
                                <img
                                    src={userProfile.photoURL}
                                    alt={userProfile.displayName}
                                    className="w-8 h-8 rounded-full object-cover"
                                />
                            ) : (
                                <div className="w-8 h-8 rounded-full bg-[var(--background-highlight)] flex items-center justify-center">
                                    <User className="w-4 h-4" />
                                </div>
                            )}
                            {!isCollapsed && (
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">
                                        {userProfile.displayName}
                                    </p>
                                    <p className="text-xs text-[var(--foreground-muted)] truncate">
                                        View profile
                                    </p>
                                </div>
                            )}
                        </Link>
                        {!isCollapsed && (
                            <button
                                onClick={signOut}
                                className="p-2 rounded-full hover:bg-[var(--sidebar-item-hover)] transition-colors text-[var(--foreground-muted)] hover:text-[var(--error)]"
                                title="Sign out"
                            >
                                <LogOut className="w-5 h-5" />
                            </button>
                        )}
                    </div>
                )}
            </div>
        </aside>
    );
}

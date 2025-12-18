'use client';

import { Sidebar } from './Sidebar';
import { Player } from '@/components/player/Player';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';

interface MainLayoutProps {
    children: React.ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
    const { user, loading, userProfile } = useAuth();
    const router = useRouter();
    const pathname = usePathname();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

    // Auth-free paths
    const publicPaths = ['/login', '/signup'];
    const isPublicPath = publicPaths.includes(pathname);

    useEffect(() => {
        if (!loading) {
            if (!user && !isPublicPath) {
                router.push('/login');
            } else if (user && userProfile && !userProfile.onboardingComplete && pathname !== '/onboarding') {
                router.push('/onboarding');
            }
        }
    }, [user, loading, userProfile, pathname, router, isPublicPath]);

    // Close mobile menu on route change
    useEffect(() => {
        setIsMobileMenuOpen(false);
    }, [pathname]);

    // Don't show layout wrapper for auth pages
    if (isPublicPath) {
        return <>{children}</>;
    }

    // Show loading state while checking auth
    if (loading) {
        return (
            <div className="min-h-screen bg-[var(--background)] flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin" />
                    <p className="text-[var(--foreground-muted)]">Loading...</p>
                </div>
            </div>
        );
    }

    // Don't render if not authenticated
    if (!user) {
        return null;
    }

    return (
        <div className="min-h-screen bg-[var(--background)]">
            {/* Mobile Header */}
            <header className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-[var(--background-elevated)] border-b border-[var(--border)] flex items-center justify-between px-4 z-50">
                <button
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    className="p-2 text-[var(--foreground-muted)] hover:text-white"
                >
                    {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
                <span className="font-bold text-lg">Isai</span>
                <div className="w-10" /> {/* Spacer for centering */}
            </header>

            {/* Mobile Sidebar Overlay */}
            {isMobileMenuOpen && (
                <div
                    className="lg:hidden fixed inset-0 bg-black/50 z-40"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}

            {/* Mobile Sidebar */}
            <div className={`
        lg:hidden fixed top-14 left-0 bottom-24 w-64 z-40
        bg-[var(--sidebar-background)]
        transform transition-transform duration-300
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
                <Sidebar />
            </div>

            {/* Desktop Sidebar */}
            <div className="hidden lg:block">
                <Sidebar />
            </div>

            {/* Main Content */}
            <main
                className={`
          pt-14 lg:pt-0
          pb-24
          transition-all duration-300
          ${isSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'}
          h-screen overflow-y-auto
        `}
            >
                <div className="min-h-full">
                    {children}
                </div>
            </main>

            {/* Player */}
            <Player />
        </div>
    );
}

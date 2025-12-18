'use client';

import { AuthProvider } from '@/contexts/AuthContext';
import { PlayerProvider } from '@/contexts/PlayerContext';

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <AuthProvider>
            <PlayerProvider>
                {children}
            </PlayerProvider>
        </AuthProvider>
    );
}

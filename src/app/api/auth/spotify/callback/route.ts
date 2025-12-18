import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const error = searchParams.get('error');

    // Get the base URL, preferring 127.0.0.1 for development
    const baseUrl = process.env.NODE_ENV === 'production' 
        ? new URL(request.url).origin
        : 'http://127.0.0.1:3000';

    if (error) {
        console.error('Spotify OAuth error:', error);
        return NextResponse.redirect(new URL(`/login?error=spotify_denied`, baseUrl));
    }

    if (!code) {
        console.error('No code received from Spotify');
        return NextResponse.redirect(new URL(`/login?error=no_code`, baseUrl));
    }

    try {
        console.log('Exchanging code for tokens...');
        const tokenResponse = await fetch('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Authorization': `Basic ${Buffer.from(
                    `${process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
                ).toString('base64')}`,
            },
            body: new URLSearchParams({
                grant_type: 'authorization_code',
                code,
                redirect_uri: process.env.NEXT_PUBLIC_SPOTIFY_REDIRECT_URI!,
            }),
        });

        if (!tokenResponse.ok) {
            const errorData = await tokenResponse.text();
            console.error('Token exchange failed:', tokenResponse.status, errorData);
            throw new Error(`Failed to exchange code: ${tokenResponse.status}`);
        }

        const tokens = await tokenResponse.json();
        console.log('Token exchange successful, access_token received');

        // Create a response with the tokens stored in cookies
        const response = NextResponse.redirect(new URL('/', baseUrl));

        // Set access token cookie (expires in 1 hour)
        response.cookies.set('spotify_access_token', tokens.access_token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 3600,
            path: '/',
        });

        // Set refresh token cookie (long-lived)
        if (tokens.refresh_token) {
            response.cookies.set('spotify_refresh_token', tokens.refresh_token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 30 * 24 * 60 * 60, // 30 days
                path: '/',
            });
        }

        return response;
    } catch (error) {
        console.error('Spotify auth error:', error);
        return NextResponse.redirect(new URL('/login?error=auth_failed', baseUrl));
    }
}


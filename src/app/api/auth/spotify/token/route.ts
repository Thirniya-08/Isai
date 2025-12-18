import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET() {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get('spotify_access_token')?.value;

    if (!accessToken) {
        return NextResponse.json({ accessToken: null });
    }

    return NextResponse.json({ accessToken });
}

export async function DELETE() {
    const response = NextResponse.json({ success: true });

    response.cookies.delete('spotify_access_token');
    response.cookies.delete('spotify_refresh_token');

    return response;
}

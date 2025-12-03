import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { generateState, buildAuthorizationUrl } from '@/lib/oauth';

export async function GET() {
  // Generate state for CSRF protection
  const state = generateState();

  // Build authorization URL with PKCE
  const { url: authUrl, codeVerifier } = await buildAuthorizationUrl(state);

  // Store state and code_verifier in cookies for validation on callback
  const cookieStore = await cookies();

  cookieStore.set('oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 10, // 10 minutes
  });

  // Store PKCE code_verifier (required for token exchange)
  if (codeVerifier) {
    cookieStore.set('oauth_code_verifier', codeVerifier, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 10, // 10 minutes
    });
  }

  return NextResponse.redirect(authUrl);
}

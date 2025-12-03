import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { exchangeCodeForTokens, getUserInfo } from '@/lib/oauth';
import { setSession } from '@/lib/session';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');
  const errorDescription = searchParams.get('error_description');

  const baseUrl = request.nextUrl.origin;

  // Handle OAuth errors
  if (error) {
    const errorUrl = new URL('/callback/error', baseUrl);
    errorUrl.searchParams.set('error', error);
    if (errorDescription) {
      errorUrl.searchParams.set('error_description', errorDescription);
    }
    return NextResponse.redirect(errorUrl);
  }

  // Validate required parameters
  if (!code || !state) {
    const errorUrl = new URL('/callback/error', baseUrl);
    errorUrl.searchParams.set('error', 'invalid_request');
    errorUrl.searchParams.set('error_description', 'Missing authorization code or state parameter');
    return NextResponse.redirect(errorUrl);
  }

  // Get stored state and code_verifier
  const cookieStore = await cookies();
  const storedState = cookieStore.get('oauth_state')?.value;
  const codeVerifier = cookieStore.get('oauth_code_verifier')?.value;

  // Verify state to prevent CSRF attacks
  if (!storedState || storedState !== state) {
    const errorUrl = new URL('/callback/error', baseUrl);
    errorUrl.searchParams.set('error', 'invalid_state');
    errorUrl.searchParams.set('error_description', 'Invalid state parameter - possible CSRF attack');
    return NextResponse.redirect(errorUrl);
  }

  // Validate PKCE code_verifier is present
  if (!codeVerifier) {
    const errorUrl = new URL('/callback/error', baseUrl);
    errorUrl.searchParams.set('error', 'missing_code_verifier');
    errorUrl.searchParams.set('error_description', 'PKCE code_verifier not found - session may have expired');
    return NextResponse.redirect(errorUrl);
  }

  // Clear the OAuth cookies (allowed in Route Handler)
  cookieStore.delete('oauth_state');
  cookieStore.delete('oauth_code_verifier');

  try {
    // Exchange code for tokens with PKCE code_verifier
    const tokens = await exchangeCodeForTokens(code, codeVerifier);

    // Get user info
    const userInfo = await getUserInfo(tokens.access_token);

    // Store session (this sets cookies, allowed in Route Handler)
    await setSession({
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: Date.now() + tokens.expires_in * 1000,
      user: {
        sub: userInfo.sub,
        email: userInfo.email,
        name: userInfo.name,
        email_verified: userInfo.email_verified,
      },
    });

    // Redirect to home on success
    return NextResponse.redirect(new URL('/', baseUrl));
  } catch (err) {
    console.error('Token exchange failed:', err);
    const errorUrl = new URL('/callback/error', baseUrl);
    errorUrl.searchParams.set('error', 'token_exchange_failed');
    errorUrl.searchParams.set(
      'error_description',
      err instanceof Error ? err.message : 'Failed to complete authentication'
    );
    return NextResponse.redirect(errorUrl);
  }
}

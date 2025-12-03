import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { config } from '@/lib/oauth';

export async function GET(request: NextRequest) {
  const session = await getSession();
  const accessToken = session?.accessToken;
  const baseUrl = request.nextUrl.origin;

  // Note: We delete the session cookie on the response object, not via clearSession(),
  // because NextResponse.redirect() creates a new response that wouldn't include
  // the cookie deletion headers from cookieStore.delete()

  if (accessToken) {
    try {
      // Build logout URL with post_logout_redirect_uri
      const logoutUrl = new URL(`${config.skeletonApiUrl}/api/v1/auth/logout`);
      logoutUrl.searchParams.set('post_logout_redirect_uri', baseUrl);

      // Call Skeleton logout endpoint with Authorization header
      const response = await fetch(logoutUrl.toString(), {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        redirect: 'manual', // Don't follow redirects automatically
      });

      // Get the redirect URL (Auth0 logout)
      const location = response.headers.get('location');
      if (location) {
        // Redirect the user's browser to complete Auth0 logout
        const redirectResponse = NextResponse.redirect(location);
        // Delete the session cookie on THIS response object
        redirectResponse.cookies.delete('skeleton_session');
        return redirectResponse;
      }
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  // Fallback: redirect to home
  const redirectResponse = NextResponse.redirect(new URL('/', baseUrl));
  redirectResponse.cookies.delete('skeleton_session');
  return redirectResponse;
}

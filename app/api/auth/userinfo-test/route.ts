import { NextResponse } from 'next/server';
import { getSessionWithRefresh } from '@/lib/session';
import { getUserInfo } from '@/lib/oauth';

// HTML escape to prevent XSS
function escapeHtml(str: string): string {
  return str.replace(/[&<>"']/g, (char) => {
    const escapeMap: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return escapeMap[char] || char;
  });
}

export async function GET() {
  const session = await getSessionWithRefresh();

  if (!session?.accessToken) {
    // Return HTML page showing not authenticated
    return new NextResponse(
      `<!DOCTYPE html>
      <html>
        <head><title>User Info - Not Authenticated</title></head>
        <body style="font-family: system-ui, sans-serif; padding: 2rem;">
          <h1 style="color: #dc2626;">Not Authenticated</h1>
          <p>You need to log in first.</p>
          <a href="/" style="color: #2563eb;">Return to Home</a>
        </body>
      </html>`,
      {
        headers: { 'Content-Type': 'text/html' },
      }
    );
  }

  try {
    // Fetch fresh user info
    const userInfo = await getUserInfo(session.accessToken);

    // Return HTML page with user info (escaped to prevent XSS)
    return new NextResponse(
      `<!DOCTYPE html>
      <html>
        <head><title>User Info - API Response</title></head>
        <body style="font-family: system-ui, sans-serif; padding: 2rem; max-width: 800px; margin: 0 auto;">
          <h1>User Info from Skeleton API</h1>
          <p style="color: #22c55e;">Successfully fetched user info!</p>

          <h2>API Response:</h2>
          <pre style="background: #f3f4f6; padding: 1rem; border-radius: 0.5rem; overflow: auto;">
${escapeHtml(JSON.stringify(userInfo, null, 2))}
          </pre>

          <p style="margin-top: 2rem;">
            <a href="/" style="color: #2563eb;">Return to Home</a>
          </p>
        </body>
      </html>`,
      {
        headers: { 'Content-Type': 'text/html' },
      }
    );
  } catch (error) {
    console.error('Error fetching user info:', error);

    // Return generic error message to user (don't expose internal error details)
    return new NextResponse(
      `<!DOCTYPE html>
      <html>
        <head><title>User Info - Error</title></head>
        <body style="font-family: system-ui, sans-serif; padding: 2rem;">
          <h1 style="color: #dc2626;">Error</h1>
          <p>Failed to fetch user info from Skeleton API.</p>
          <pre style="background: #fee2e2; padding: 1rem; border-radius: 0.5rem;">
${escapeHtml('An error occurred while fetching user info. Please try again.')}
          </pre>
          <a href="/" style="color: #2563eb;">Return to Home</a>
        </body>
      </html>`,
      {
        headers: { 'Content-Type': 'text/html' },
      }
    );
  }
}

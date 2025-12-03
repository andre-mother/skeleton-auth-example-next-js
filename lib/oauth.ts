// OAuth configuration and helpers for Skeleton API

// Validate required environment variables at module load
if (!process.env.CLIENT_ID) {
  throw new Error('CLIENT_ID environment variable is required');
}

export const config = {
  clientId: process.env.CLIENT_ID,
  clientSecret: process.env.CLIENT_SECRET || '', // Optional for public clients
  redirectUri: process.env.REDIRECT_URI || 'http://localhost:3001/callback',
  skeletonApiUrl: process.env.SKELETON_API_URL || 'http://localhost:8000',
};

// Generate a random state parameter for CSRF protection
export function generateState(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Generate a cryptographically random code verifier for PKCE
export function generateCodeVerifier(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  // Use base64url encoding (RFC 7636)
  return btoa(String.fromCharCode(...array))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

// Generate code challenge from verifier using SHA-256
export async function generateCodeChallenge(verifier: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  // Use base64url encoding
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

// Build the authorization URL with PKCE support
export async function buildAuthorizationUrl(
  state: string,
  codeVerifier?: string
): Promise<{ url: string; codeVerifier?: string }> {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: 'read:email openid profile',
    state: state,
  });

  let verifier = codeVerifier;

  // Always use PKCE (required for public clients, recommended for all)
  if (!verifier) {
    verifier = generateCodeVerifier();
  }
  const codeChallenge = await generateCodeChallenge(verifier);
  params.set('code_challenge', codeChallenge);
  params.set('code_challenge_method', 'S256');

  return {
    url: `${config.skeletonApiUrl}/api/v1/oauth/authorize?${params.toString()}`,
    codeVerifier: verifier,
  };
}

// Exchange authorization code for tokens (with PKCE support)
export async function exchangeCodeForTokens(
  code: string,
  codeVerifier: string
): Promise<{
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
}> {
  const params: Record<string, string> = {
    grant_type: 'authorization_code',
    client_id: config.clientId,
    code: code,
    redirect_uri: config.redirectUri,
    code_verifier: codeVerifier, // PKCE: Required for public clients
  };

  // Include client_secret only for confidential clients
  if (config.clientSecret) {
    params.client_secret = config.clientSecret;
  }

  const response = await fetch(`${config.skeletonApiUrl}/api/v1/oauth/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(params),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Token exchange failed: ${error}`);
  }

  return response.json();
}

// Refresh an access token
export async function refreshAccessToken(refreshToken: string): Promise<{
  access_token: string;
  refresh_token: string;
  expires_in: number;
}> {
  const params: Record<string, string> = {
    grant_type: 'refresh_token',
    client_id: config.clientId,
    refresh_token: refreshToken,
  };

  // Include client_secret only for confidential clients
  if (config.clientSecret) {
    params.client_secret = config.clientSecret;
  }

  const response = await fetch(`${config.skeletonApiUrl}/api/v1/oauth/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(params),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Token refresh failed: ${error}`);
  }

  return response.json();
}

// Get user info from Skeleton
export async function getUserInfo(accessToken: string): Promise<{
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
  picture?: string;
}> {
  const response = await fetch(`${config.skeletonApiUrl}/api/v1/oauth/userinfo`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to get user info: ${error}`);
  }

  return response.json();
}

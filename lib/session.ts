import { cookies } from 'next/headers';
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';
import { refreshAccessToken } from './oauth';

// Session management using AES-256-GCM encrypted cookies

const SESSION_COOKIE_NAME = 'skeleton_session';
const ALGORITHM = 'aes-256-gcm';

// Validate SESSION_SECRET at module load
const SESSION_SECRET = process.env.SESSION_SECRET;
if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
  throw new Error('SESSION_SECRET environment variable must be at least 32 characters');
}

// Derive encryption key from secret
const encryptionKey = scryptSync(SESSION_SECRET, 'skeleton-oauth-salt', 32);

export interface SessionData {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: number;
  user?: {
    sub: string;
    email: string;
    name?: string;
    email_verified?: boolean;
  };
}

// Encrypt session data using AES-256-GCM
function encodeSession(data: SessionData): string {
  const iv = randomBytes(16);
  const cipher = createCipheriv(ALGORITHM, encryptionKey, iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(data), 'utf8'),
    cipher.final()
  ]);
  const authTag = cipher.getAuthTag();
  // Format: iv (16 bytes) + authTag (16 bytes) + encrypted data
  return Buffer.concat([iv, authTag, encrypted]).toString('base64');
}

// Decrypt session data
function decodeSession(encoded: string): SessionData | null {
  try {
    const data = Buffer.from(encoded, 'base64');
    // Extract components: iv (16 bytes) + authTag (16 bytes) + encrypted
    const iv = data.subarray(0, 16);
    const authTag = data.subarray(16, 32);
    const encrypted = data.subarray(32);

    const decipher = createDecipheriv(ALGORITHM, encryptionKey, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final()
    ]);

    return JSON.parse(decrypted.toString('utf8'));
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionData | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

  if (!sessionCookie?.value) {
    return null;
  }

  return decodeSession(sessionCookie.value);
}

export async function setSession(data: SessionData): Promise<void> {
  const cookieStore = await cookies();
  const encoded = encodeSession(data);

  cookieStore.set(SESSION_COOKIE_NAME, encoded, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

// Helper to check if token needs refresh (5 minutes before expiry)
function shouldRefreshToken(session: SessionData): boolean {
  return !!(
    session.expiresAt &&
    session.refreshToken &&
    Date.now() > session.expiresAt - 5 * 60 * 1000
  );
}

// Get session with automatic token refresh
export async function getSessionWithRefresh(): Promise<SessionData | null> {
  const session = await getSession();
  if (!session?.accessToken) return null;

  if (shouldRefreshToken(session)) {
    try {
      const tokens = await refreshAccessToken(session.refreshToken!);
      session.accessToken = tokens.access_token;
      session.refreshToken = tokens.refresh_token;
      session.expiresAt = Date.now() + tokens.expires_in * 1000;
      await setSession(session);
    } catch (refreshError) {
      console.error('Token refresh failed:', refreshError);
      await clearSession();
      return null;
    }
  }

  return session;
}

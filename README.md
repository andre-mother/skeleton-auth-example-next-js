# Skeleton OAuth Demo (doc-validation)

A minimal Next.js application that demonstrates the Skeleton OAuth 2.0 authentication flow.

## Features

- OAuth 2.0 Authorization Code flow
- Login with Skeleton
- Display user information
- Proper logout (clears both local session AND Auth0 session)
- Token refresh support

## Setup

### 1. Install Dependencies

```bash
cd doc-validation
npm install
```

### 2. Configure Environment

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` with your OAuth credentials:

```env
CLIENT_ID=your_client_id_here
CLIENT_SECRET=your_client_secret_here
REDIRECT_URI=http://localhost:3001/callback
SKELETON_API_URL=http://localhost:8000
SESSION_SECRET=your-session-secret-here-at-least-32-chars
```

### 3. Register Your OAuth Application

Before running the app, you need to register an OAuth application in Skeleton:

1. Go to Skeleton's developer settings
2. Create a new OAuth application
3. Set the redirect URI to `http://localhost:3001/callback`
4. Set the post-logout redirect URI to `http://localhost:3001/` (Same place as the Redirect URI)
5. Copy the Client ID and Client Secret to your `.env` file

### 4. Run the Application

```bash
npm run dev
```

The app will be available at [http://localhost:3001](http://localhost:3001)

## How It Works

### Login Flow

1. User clicks "Login with Skeleton"
2. App generates a state parameter for CSRF protection
3. User is redirected to Skeleton's authorization endpoint
4. User authenticates (via Auth0)
5. Skeleton redirects back with an authorization code
6. App exchanges the code for tokens (server-side)
7. User info is fetched and stored in session

### Logout Flow

The logout implementation follows Skeleton's recommended pattern:

1. Local session is cleared
2. App calls Skeleton's logout endpoint with the access token in Authorization header
3. Skeleton returns a redirect to Auth0's logout endpoint
4. User's browser follows the redirect to terminate Auth0 session
5. User is redirected back to the app

This ensures complete logout - both the local session AND the Auth0 session are terminated, preventing "auto-login" behavior.

## File Structure

```
doc-validation/
├── app/
│   ├── api/
│   │   └── auth/
│   │       ├── login/route.ts      # Initiates OAuth flow
│   │       ├── logout/route.ts     # Handles complete logout
│   │       ├── userinfo/route.ts   # API endpoint for user info
│   │       └── userinfo-test/route.ts # Test page for API calls
│   ├── callback/
│   │   ├── route.ts                # OAuth callback handler (Route Handler)
│   │   └── error/page.tsx          # Error display page
│   ├── layout.tsx
│   └── page.tsx                    # Home page with user info
├── lib/
│   ├── oauth.ts                    # OAuth helpers and config
│   └── session.ts                  # Session management
├── .env.example
├── package.json
└── README.md
```

## Technical Notes

### Why Route Handler for Callback?

In Next.js 15, cookies can only be modified (set/delete) in Route Handlers or Server Actions,
not in Server Components (page.tsx). Since the OAuth callback needs to:
1. Delete the state cookie (CSRF validation)
2. Set the session cookie (store tokens)

We use a Route Handler (`route.ts`) instead of a page component for the callback endpoint.

## Security Notes

- State parameter is used to prevent CSRF attacks
- Tokens are stored in httpOnly cookies (server-side sessions)
- Client secret is only used on the server, never exposed to client
- Logout properly terminates both local and Auth0 sessions

## Scopes Requested

This demo app requests the following scopes:

- `openid` - Required for OIDC
- `profile` - Access to name and profile picture
- `read:email` - Access to email data

You can modify the requested scopes in `lib/oauth.ts`.

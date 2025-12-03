import { getSession, type SessionData } from '@/lib/session';

export default async function HomePage() {
  const session = await getSession();
  const isAuthenticated = !!session?.accessToken;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb' }}>
      {/* Header */}
      <header
        style={{
          backgroundColor: '#1f2937',
          color: 'white',
          padding: '1rem 2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Skeleton OAuth Demo</h1>
        {isAuthenticated ? (
          <a
            href="/api/auth/logout"
            style={{
              backgroundColor: '#dc2626',
              color: 'white',
              padding: '0.5rem 1rem',
              borderRadius: '0.375rem',
              textDecoration: 'none',
              fontSize: '0.875rem',
            }}
          >
            Logout
          </a>
        ) : (
          <a
            href="/api/auth/login"
            style={{
              backgroundColor: '#2563eb',
              color: 'white',
              padding: '0.5rem 1rem',
              borderRadius: '0.375rem',
              textDecoration: 'none',
              fontSize: '0.875rem',
            }}
          >
            Login with Skeleton
          </a>
        )}
      </header>

      {/* Main Content */}
      <main style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem' }}>
        {isAuthenticated ? (
          <AuthenticatedContent session={session} />
        ) : (
          <UnauthenticatedContent />
        )}
      </main>
    </div>
  );
}

function UnauthenticatedContent() {
  return (
    <div
      style={{
        backgroundColor: 'white',
        borderRadius: '0.5rem',
        padding: '2rem',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        textAlign: 'center',
      }}
    >
      <h2 style={{ marginTop: 0 }}>Welcome to the OAuth Demo</h2>
      <p style={{ color: '#6b7280' }}>
        This app demonstrates the OAuth 2.0 authentication flow with Skeleton.
      </p>
      <ul style={{ textAlign: 'left', color: '#374151' }}>
        <li>Click <strong>Login with Skeleton</strong> to start the OAuth flow</li>
        <li>You&apos;ll be redirected to Skeleton to authenticate</li>
        <li>After authorization, you&apos;ll see your user information</li>
        <li>Click <strong>Logout</strong> to sign out completely (including Auth0 session)</li>
      </ul>
      <a
        href="/api/auth/login"
        style={{
          display: 'inline-block',
          backgroundColor: '#2563eb',
          color: 'white',
          padding: '0.75rem 1.5rem',
          borderRadius: '0.375rem',
          textDecoration: 'none',
          marginTop: '1rem',
          fontSize: '1rem',
        }}
      >
        Login with Skeleton
      </a>
    </div>
  );
}

function AuthenticatedContent({ session }: { session: SessionData }) {
  const user = session.user;
  const expiresAt = session.expiresAt ? new Date(session.expiresAt) : null;

  return (
    <>
      {/* User Info Card */}
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '0.5rem',
          padding: '2rem',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          marginBottom: '1.5rem',
        }}
      >
        <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span
            style={{
              display: 'inline-block',
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#22c55e',
            }}
          />
          Authenticated
        </h2>

        <div style={{ marginTop: '1.5rem' }}>
          <h3 style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>
            User Information
          </h3>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              <InfoRow label="Subject (sub)" value={user?.sub || 'N/A'} />
              <InfoRow label="Email" value={user?.email || 'N/A'} />
              <InfoRow label="Name" value={user?.name || 'Not provided'} />
              <InfoRow
                label="Email Verified"
                value={
                  <span
                    style={{
                      color: user?.email_verified ? '#22c55e' : '#f59e0b',
                      fontWeight: 500,
                    }}
                  >
                    {user?.email_verified ? 'Yes' : 'No'}
                  </span>
                }
              />
            </tbody>
          </table>
        </div>
      </div>

      {/* Token Info Card */}
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '0.5rem',
          padding: '2rem',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        }}
      >
        <h3 style={{ marginTop: 0, fontSize: '1rem' }}>Session Information</h3>

        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <InfoRow
              label="Access Token"
              value={
                <code
                  style={{
                    backgroundColor: '#f3f4f6',
                    padding: '0.25rem 0.5rem',
                    borderRadius: '0.25rem',
                    fontSize: '0.75rem',
                    wordBreak: 'break-all',
                  }}
                >
                  {session.accessToken
                    ? `${session.accessToken.substring(0, 50)}...`
                    : 'N/A'}
                </code>
              }
            />
            <InfoRow
              label="Refresh Token"
              value={
                <span style={{ color: session.refreshToken ? '#22c55e' : '#dc2626' }}>
                  {session.refreshToken ? 'Present' : 'Not available'}
                </span>
              }
            />
            <InfoRow
              label="Token Expires"
              value={expiresAt ? expiresAt.toLocaleString() : 'Unknown'}
            />
          </tbody>
        </table>

        <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #e5e7eb' }}>
          <h4 style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>
            Test API Call
          </h4>
          <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '1rem' }}>
            Click below to fetch fresh user info from the Skeleton API:
          </p>
          <UserInfoButton />
        </div>
      </div>
    </>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <tr>
      <td
        style={{
          padding: '0.75rem 0',
          borderBottom: '1px solid #e5e7eb',
          color: '#6b7280',
          width: '140px',
          verticalAlign: 'top',
        }}
      >
        {label}
      </td>
      <td
        style={{
          padding: '0.75rem 0',
          borderBottom: '1px solid #e5e7eb',
          color: '#111827',
        }}
      >
        {value}
      </td>
    </tr>
  );
}

function UserInfoButton() {
  return (
    <form action="/api/auth/userinfo-test">
      <button
        type="submit"
        style={{
          backgroundColor: '#f3f4f6',
          border: '1px solid #d1d5db',
          padding: '0.5rem 1rem',
          borderRadius: '0.375rem',
          cursor: 'pointer',
          fontSize: '0.875rem',
        }}
      >
        Fetch User Info from API
      </button>
    </form>
  );
}

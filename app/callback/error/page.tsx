interface PageProps {
  searchParams: Promise<{ error?: string; error_description?: string }>;
}

export default async function CallbackErrorPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { error, error_description } = params;

  return (
    <div style={{ padding: '2rem', fontFamily: 'system-ui, sans-serif', maxWidth: '600px', margin: '0 auto' }}>
      <h1 style={{ color: '#dc2626', marginBottom: '1rem' }}>Authentication Error</h1>

      <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '0.5rem', padding: '1rem', marginBottom: '1.5rem' }}>
        <p style={{ margin: 0, fontWeight: 500 }}>
          <strong>Error:</strong> {error || 'Unknown error'}
        </p>
        {error_description && (
          <p style={{ margin: '0.5rem 0 0 0', color: '#6b7280' }}>
            {error_description}
          </p>
        )}
      </div>

      <div style={{ display: 'flex', gap: '1rem' }}>
        <a
          href="/api/auth/login"
          style={{
            backgroundColor: '#2563eb',
            color: 'white',
            padding: '0.5rem 1rem',
            borderRadius: '0.375rem',
            textDecoration: 'none',
          }}
        >
          Try Again
        </a>
        <a
          href="/"
          style={{
            backgroundColor: '#f3f4f6',
            color: '#374151',
            padding: '0.5rem 1rem',
            borderRadius: '0.375rem',
            textDecoration: 'none',
          }}
        >
          Return to Home
        </a>
      </div>
    </div>
  );
}

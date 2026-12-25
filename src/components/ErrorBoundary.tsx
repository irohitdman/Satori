import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch() {
    // Error captured and displayed in recovery fallback UI
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          padding: 32,
          backgroundColor: '#060606',
          color: '#F4F4F6',
          fontFamily: "'Inter', system-ui, sans-serif",
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontFamily: "'Space Grotesk', system-ui, sans-serif",
            fontWeight: 700,
            fontSize: 28,
            letterSpacing: '-0.03em',
          }}
        >
          satori<span style={{ color: '#E63329' }}>.</span> hit an unexpected snag
        </div>
        <div style={{ maxWidth: 460, fontSize: 13, lineHeight: 1.55, color: '#9CA3AF' }}>
          {this.state.message}
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              height: 36,
              padding: '0 18px',
              backgroundColor: '#FFFFFF',
              color: '#060606',
              border: '1px solid #FFFFFF',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Reload App
          </button>
          <button
            type="button"
            onClick={() => {
              try {
                localStorage.removeItem('satori_app_state_v1');
              } catch {}
              window.location.reload();
            }}
            style={{
              height: 36,
              padding: '0 18px',
              backgroundColor: 'transparent',
              color: '#F4F4F6',
              border: '1px solid #3A3D46',
              fontSize: 12.5,
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Reset Local Cache
          </button>
        </div>
      </div>
    );
  }
}

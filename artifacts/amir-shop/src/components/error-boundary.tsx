import { Component, type ReactNode } from 'react';

import { captureError } from '../lib/sentry';

type Props = { children: ReactNode };
type State = { hasError: boolean };

/** Last-resort guard: show a clear Arabic message instead of a black screen. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Amir Shop startup/render error:', error);
    captureError(error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div
        dir="rtl"
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          padding: '2rem',
          textAlign: 'center',
          background: '#090910',
          color: '#f5f0e6',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <h1 style={{ fontSize: '1.5rem', margin: 0 }}>أمير شوب</h1>
        <p style={{ margin: 0, opacity: 0.85 }}>
          حدث خطأ أثناء تحميل المتجر. حاول تحديث الصفحة، وإن استمرت المشكلة
          تواصل مع الدعم.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            padding: '0.6rem 1.4rem',
            borderRadius: '999px',
            border: '1px solid #d4af37',
            background: 'transparent',
            color: '#d4af37',
            cursor: 'pointer',
            fontSize: '1rem',
          }}
        >
          تحديث الصفحة
        </button>
      </div>
    );
  }
}

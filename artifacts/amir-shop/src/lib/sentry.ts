import * as Sentry from '@sentry/react';

/**
 * Sentry error monitoring. Active only when VITE_SENTRY_DSN is set
 * (Vercel env / local .env.local). The DSN is a public client key,
 * but it still lives in env, never hardcoded.
 * Privacy: no default PII, no Session Replay (payment proofs pass
 * through this UI), tracing sampled low in production.
 */
export function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: import.meta.env.PROD ? 0.1 : 1.0,
    // SDK v11 sends no default PII unless explicitly enabled; we never enable it.
  });
}

export function captureError(error: unknown) {
  Sentry.captureException(error);
}

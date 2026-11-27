import { createClient, SupabaseAuthAdapter } from '@neondatabase/neon-js';
import logger from '../utils/logger';

const COMPONENT_NAME = 'NeonClient';

const authUrl = import.meta.env.VITE_NEON_AUTH_URL;
const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL;

logger.info(COMPONENT_NAME, 'Initializing Neon client', {
  hasAuthUrl: !!authUrl,
  hasDataApiUrl: !!dataApiUrl,
});

// Neon Auth (logins) + Neon Data API (queries), using the
// Supabase-compatible auth API so neon.auth.* matches what the
// app used before (signInWithPassword, onAuthStateChange, ...).
export const neon = createClient({
  auth: {
    adapter: SupabaseAuthAdapter(),
    url: authUrl,
  },
  dataApi: {
    url: dataApiUrl,
  },
});

// The auth library cancels an in-flight session check whenever a newer one
// starts (for example when the tab regains focus). A cancelled check rejects
// with an AbortError, which would otherwise fail whatever query or sign-in
// check was waiting on it. Retrying joins the newer check instead.
// getJWTToken is what the Data API calls for a token before every query.
const isAbortError = (err) => err?.name === 'AbortError' || /\baborted\b/i.test(err?.message || '');

const retryOnAbort = (fn, attempts = 3) => async (...args) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn(...args);
    } catch (err) {
      if (!isAbortError(err) || attempt >= attempts) throw err;
      logger.warn(COMPONENT_NAME, 'Session check was cancelled, retrying', { attempt });
    }
  }
};

neon.auth.getSession = retryOnAbort(neon.auth.getSession.bind(neon.auth));
neon.auth.getJWTToken = retryOnAbort(neon.auth.getJWTToken.bind(neon.auth));

logger.info(COMPONENT_NAME, 'Neon client initialized');

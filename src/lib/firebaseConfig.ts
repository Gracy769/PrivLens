export interface PrivLensFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  recaptchaSiteKey: string;
  appCheckDebug: boolean;
}

const env =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env
    : ({} as Record<string, string | undefined>);

/**
 * Firebase Web App & App Check configuration.
 * Defaults intentionally use "$API_KEY" placeholders so you can plug in your
 * own Firebase project values via Cloudflare Pages environment variables or .env
 * right before deploying.
 */
export const FIREBASE_CONFIG: PrivLensFirebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || '$API_KEY',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '$API_KEY',
  projectId: env.VITE_FIREBASE_PROJECT_ID || '$API_KEY',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || '$API_KEY',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '$API_KEY',
  appId: env.VITE_FIREBASE_APP_ID || '$API_KEY',
  recaptchaSiteKey: env.VITE_FIREBASE_RECAPTCHA_SITE_KEY || '$API_KEY',
  appCheckDebug: env.VITE_FIREBASE_APPCHECK_DEBUG === 'true',
};

export function isPlaceholderValue(val: string | undefined): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  return (
    trimmed.length === 0 ||
    trimmed === '$API_KEY' ||
    trimmed.startsWith('MY_') ||
    trimmed.startsWith('YOUR_')
  );
}

export function isFirebaseConfigured(): boolean {
  return (
    !isPlaceholderValue(FIREBASE_CONFIG.apiKey) &&
    !isPlaceholderValue(FIREBASE_CONFIG.projectId) &&
    !isPlaceholderValue(FIREBASE_CONFIG.appId)
  );
}

export function isAppCheckConfigured(): boolean {
  const host = typeof window === 'undefined' ? '' : window.location?.hostname || '';
  const isLocalhost = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  return !isPlaceholderValue(FIREBASE_CONFIG.recaptchaSiteKey) ||
    (FIREBASE_CONFIG.appCheckDebug && isLocalhost);
}

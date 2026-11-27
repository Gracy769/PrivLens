import {
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';
import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { FIREBASE_CONFIG, isFirebaseConfigured } from './firebaseConfig';
import { clearAllStoredData } from './storage';

export interface AuthUser {
  uid: string;
  email: string;
  displayName: string;
  provider: 'email' | 'google' | 'preview';
}

const PREVIEW_USER_KEY = 'privlens_preview_user_v1';

let cachedAuth: Auth | null = null;

export function getFirebaseAuthInstance(): Auth | null {
  if (!isFirebaseConfigured()) return null;
  try {
    const existing = getApps();
    const app: FirebaseApp =
      existing.length > 0
        ? existing[0]
        : initializeApp({
            apiKey: FIREBASE_CONFIG.apiKey,
            authDomain: FIREBASE_CONFIG.authDomain,
            projectId: FIREBASE_CONFIG.projectId,
            storageBucket: FIREBASE_CONFIG.storageBucket,
            messagingSenderId: FIREBASE_CONFIG.messagingSenderId,
            appId: FIREBASE_CONFIG.appId,
          });
    if (!cachedAuth) {
      cachedAuth = getAuth(app);
    }
    return cachedAuth;
  } catch {
    return null;
  }
}

function mapFirebaseUser(u: User): AuthUser {
  const isGoogle = u.providerData.some((p) => p.providerId === 'google.com');
  return {
    uid: u.uid,
    email: u.email || 'renter@privlens.app',
    displayName: u.displayName || (u.email ? u.email.split('@')[0] : 'PrivLens User'),
    provider: isGoogle ? 'google' : 'email',
  };
}

function loadPreviewUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PREVIEW_USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function savePreviewUser(user: AuthUser | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (user) {
      window.sessionStorage.setItem(PREVIEW_USER_KEY, JSON.stringify(user));
    } else {
      window.sessionStorage.removeItem(PREVIEW_USER_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

const previewListeners = new Set<(user: AuthUser | null) => void>();

function notifyPreviewListeners(user: AuthUser | null): void {
  previewListeners.forEach((cb) => cb(user));
}

export function subscribeToAuthState(
  callback: (user: AuthUser | null) => void
): () => void {
  const auth = getFirebaseAuthInstance();
  if (auth) {
    // Complete any pending mobile redirect sign-in cleanly
    void getRedirectResult(auth).catch(() => null);
    return onAuthStateChanged(auth, (fbUser) => {
      callback(fbUser ? mapFirebaseUser(fbUser) : null);
    });
  }

  callback(loadPreviewUser());
  previewListeners.add(callback);
  return () => {
    previewListeners.delete(callback);
  };
}

export function formatAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    default:
      return err instanceof Error ? err.message : 'Unable to complete sign-in. Please try again.';
  }
}

function previewUidForEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  let h = 2166136261;
  for (let i = 0; i < normalized.length; i += 1) {
    h ^= normalized.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `preview_${(h >>> 0).toString(36)}`;
}

export async function signInWithEmail(email: string, password: string): Promise<AuthUser> {
  const cleanEmail = email.trim();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const auth = getFirebaseAuthInstance();
  if (auth) {
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      return mapFirebaseUser(cred.user);
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  }

  // Deterministic preview session when Firebase $API_KEY is still unset
  const previewUser: AuthUser = {
    uid: previewUidForEmail(cleanEmail),
    email: cleanEmail,
    displayName: cleanEmail.split('@')[0],
    provider: 'preview',
  };
  savePreviewUser(previewUser);
  notifyPreviewListeners(previewUser);
  return previewUser;
}

export async function signUpWithEmail(
  name: string,
  email: string,
  password: string
): Promise<AuthUser> {
  const cleanEmail = email.trim();
  const cleanName = name.trim();
  if (cleanName.length < 2) {
    throw new Error('Please enter your name (at least 2 characters).');
  }
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  if (password.length < 6) {
    throw new Error('Please choose a password with at least 6 characters.');
  }

  const auth = getFirebaseAuthInstance();
  if (auth) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      await updateProfile(cred.user, { displayName: cleanName });
      return {
        uid: cred.user.uid,
        email: cleanEmail,
        displayName: cleanName,
        provider: 'email',
      };
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  }

  const previewUser: AuthUser = {
    uid: previewUidForEmail(cleanEmail),
    email: cleanEmail,
    displayName: cleanName,
    provider: 'preview',
  };
  savePreviewUser(previewUser);
  notifyPreviewListeners(previewUser);
  return previewUser;
}

export async function sendPasswordReset(email: string): Promise<string> {
  const cleanEmail = email.trim();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter your email address first.');
  }

  const auth = getFirebaseAuthInstance();
  if (auth) {
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      return `Password reset link sent to ${cleanEmail}. Check your inbox.`;
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  }

  return `Password reset instructions will be sent once Firebase Auth is connected for ${cleanEmail}.`;
}

export async function signInWithGoogleAccount(): Promise<AuthUser> {
  const auth = getFirebaseAuthInstance();
  if (auth) {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      return mapFirebaseUser(cred.user);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        await signInWithRedirect(auth, provider);
        throw new Error('Redirecting to Google sign-in...');
      }
      throw new Error(formatAuthError(err));
    }
  }

  const previewUser: AuthUser = {
    uid: previewUidForEmail('demo.renter@gmail.com'),
    email: 'demo.renter@gmail.com',
    displayName: 'Google Demo Renter',
    provider: 'preview',
  };
  savePreviewUser(previewUser);
  notifyPreviewListeners(previewUser);
  return previewUser;
}

export async function signOutUser(): Promise<void> {
  clearAllStoredData();
  const auth = getFirebaseAuthInstance();
  if (auth) {
    await firebaseSignOut(auth);
  }
  savePreviewUser(null);
  notifyPreviewListeners(null);
}

import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export interface VerifiedAuthUser {
  uid: string;
  email: string;
  displayName: string;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: VerifiedAuthUser;
    }
  }
}

// Ephemeral in-memory HMAC secret fallback when SESSION_SECRET is unset (never hardcoded)
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const FIREBASE_TOKEN_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_TOKEN_CACHE_ENTRIES = 500;

const verifiedFirebaseTokenCache = new Map<
  string,
  { user: VerifiedAuthUser; expiresAtMs: number }
>();

function getFirebaseWebApiKey(): string | null {
  const apiKey =
    process.env.FIREBASE_WEB_API_KEY?.trim() || process.env.VITE_FIREBASE_API_KEY?.trim();
  if (!apiKey || apiKey === '$API_KEY') return null;
  return apiKey;
}

/**
 * True when live Firebase Auth is configured on the server.
 * When true, preview session minting is disabled and every protected API call
 * must present a verified Firebase ID token.
 */
export function isFirebaseAuthRequired(): boolean {
  return getFirebaseWebApiKey() !== null;
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
}

export function issueSessionToken(user: VerifiedAuthUser): string {
  const payload = {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(payloadB64);
  return `pl.${payloadB64}.${sig}`;
}

export function verifySignedSessionToken(token: string): VerifiedAuthUser | null {
  if (!token.startsWith('pl.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, payloadB64, receivedSig] = parts;

  const expectedSig = signPayload(payloadB64);
  const a = Buffer.from(receivedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      uid?: string;
      email?: string;
      displayName?: string;
      exp?: number;
    };
    if (!parsed.uid || !parsed.email || typeof parsed.exp !== 'number') return null;
    if (!parsed.uid.startsWith('preview_')) return null;
    if (Date.now() > parsed.exp) return null;
    return {
      uid: parsed.uid,
      email: parsed.email,
      displayName: parsed.displayName || parsed.email.split('@')[0] || 'Renter',
    };
  } catch {
    return null;
  }
}

/**
 * Verifies a real Firebase ID token via Firebase Auth Identity Toolkit with a
 * bounded 5-minute SHA-256 verification cache so repeat calls run in <1ms.
 */
export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedAuthUser | null> {
  const apiKey = getFirebaseWebApiKey();
  if (!apiKey) return null;

  const tokenHash = crypto.createHash('sha256').update(idToken).digest('hex');
  const cached = verifiedFirebaseTokenCache.get(tokenHash);
  if (cached) {
    if (Date.now() < cached.expiresAtMs) {
      return cached.user;
    }
    verifiedFirebaseTokenCache.delete(tokenHash);
  }

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        displayName?: string;
        disabled?: boolean;
      }>;
    };
    const u = data.users?.[0];
    if (!u?.localId || !u?.email || u.disabled === true) return null;

    const verified: VerifiedAuthUser = {
      uid: u.localId,
      email: u.email,
      displayName: u.displayName || u.email.split('@')[0] || 'Renter',
    };

    if (verifiedFirebaseTokenCache.size >= MAX_TOKEN_CACHE_ENTRIES) {
      const oldest = verifiedFirebaseTokenCache.keys().next().value;
      if (oldest) verifiedFirebaseTokenCache.delete(oldest);
    }
    verifiedFirebaseTokenCache.set(tokenHash, {
      user: verified,
      expiresAtMs: Date.now() + FIREBASE_TOKEN_CACHE_TTL_MS,
    });
    return verified;
  } catch {
    return null;
  }
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in to access Renter Insights.' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing bearer token.' });
    return;
  }

  // 1. When live Firebase Auth is configured, ONLY accept verified Firebase ID tokens
  if (isFirebaseAuthRequired()) {
    const firebaseUser = await verifyFirebaseIdToken(token);
    if (firebaseUser) {
      req.authUser = firebaseUser;
      next();
      return;
    }
    res.status(401).json({ error: 'Invalid or expired Firebase session. Please sign in again.' });
    return;
  }

  // 2. Local/preview fallback (strictly preview_* UIDs signed by this server)
  const signedUser = verifySignedSessionToken(token);
  if (signedUser) {
    req.authUser = signedUser;
    next();
    return;
  }

  res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
}

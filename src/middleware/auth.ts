import { Request, Response, NextFunction } from 'express';
import { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateProfile, ProfileRecord } from '../db/repository.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  profile?: ProfileRecord;
}

// Read lazily at call time — dotenv.config() runs AFTER module imports,
// so module-level process.env reads would miss the .env values.
function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || 'gutthulaavinash@gmail.com').trim().toLowerCase();
}

function getAdminUids(): string[] {
  return (process.env.ADMIN_UIDS || '')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean);
}

async function resolveAuthenticatedUser(token: string) {
  const decodedToken = await adminAuth.verifyIdToken(token);

  // Firebase Admin SDK sometimes returns empty email when initialized without
  // a service account. Fall back to decoding the JWT payload directly.
  let email = (decodedToken.email || '').trim().toLowerCase();
  if (!email) {
    try {
      const payloadB64 = token.split('.')[1];
      const payloadJson = Buffer.from(payloadB64, 'base64url').toString('utf8');
      const payload = JSON.parse(payloadJson);
      email = (payload.email || '').trim().toLowerCase();
      console.log('[auth] JWT payload email fallback:', email || '(empty)', 'uid:', decodedToken.uid);
    } catch (e) {
      console.warn('[auth] JWT payload decode failed:', e);
    }
  }

  const adminEmail = getAdminEmail();
  const adminUids = getAdminUids();
  console.log('[auth] uid:', decodedToken.uid, 'email:', email || '(none)', 'adminUids:', adminUids, 'adminEmail:', adminEmail);

  // UID-based admin override — works even when email claim is missing
  const isBootstrapAdmin =
    Boolean(email && email === adminEmail) ||
    adminUids.includes(decodedToken.uid);

  const profile = await getOrCreateProfile({
    id: decodedToken.uid,
    email: email || `${decodedToken.uid}@users.mekyo.app`,
    displayName: decodedToken.name || (email ? email.split('@')[0] : '') || 'Creator',
    avatarUrl: decodedToken.picture || null,
    forceAdmin: isBootstrapAdmin,
  });

  return { decodedToken, profile };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const { decodedToken, profile } = await resolveAuthenticatedUser(token);
    req.user = decodedToken;
    req.profile = profile;
    return next();
  } catch (error) {
    console.error('Auth token verification failed:', error);
    return res.status(401).json({ error: 'Invalid or expired authentication session' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return next();
  }

  try {
    const { decodedToken, profile } = await resolveAuthenticatedUser(token);
    req.user = decodedToken;
    req.profile = profile;
  } catch (error) {
    console.warn('Optional auth token ignored:', error instanceof Error ? error.message : error);
  }
  return next();
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.profile || req.profile.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator privileges required' });
  }
  return next();
};

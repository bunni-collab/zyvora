import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { readDb, updateDb } from './store.ts';

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_LOGIN_ATTEMPTS = 8;
const LOCKOUT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

const activeSessions = new Map<string, { username: string; expiresAt: number }>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export function getAdminUsername(): string {
  return (process.env.ADMIN_USERNAME || 'ehsanali').trim().toLowerCase();
}

export function hasEnvPassword(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

export function needsAdminSetup(): boolean {
  if (hasEnvPassword()) return false;
  const db = readDb();
  return !db.adminPasswordHash;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export function verifyEnvPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const salt = 'zyvora-env-constant-check';
  const a = crypto.scryptSync(password, salt, 32);
  const b = crypto.scryptSync(expected, salt, 32);
  return crypto.timingSafeEqual(a, b);
}

export function verifyAdminCredentials(usernameInput: string, passwordInput: string): boolean {
  const expectedUser = getAdminUsername();
  const normalizedUser = usernameInput.trim().toLowerCase();
  if (normalizedUser !== expectedUser) return false;

  if (hasEnvPassword()) {
    return verifyEnvPassword(passwordInput);
  }

  const db = readDb();
  if (!db.adminPasswordHash) return false;
  return verifyPasswordHash(passwordInput, db.adminPasswordHash);
}

export function claimInitialAdminPassword(usernameInput: string, passwordInput: string): { ok: boolean; error?: string } {
  const expectedUser = getAdminUsername();
  if (usernameInput.trim().toLowerCase() !== expectedUser) {
    return { ok: false, error: `Initial setup is reserved for username "${expectedUser}".` };
  }
  if (hasEnvPassword()) {
    return { ok: false, error: 'Admin password is already managed by server environment configuration.' };
  }
  return updateDb((db) => {
    if (db.adminPasswordHash) {
      return { ok: false, error: 'Admin password has already been set. Please sign in.' };
    }
    db.adminPasswordHash = hashPassword(passwordInput);
    return { ok: true };
  });
}

function signTokenPayload(tokenId: string): string {
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(tokenId).digest('hex');
  return `${tokenId}.${sig}`;
}

function verifySignedToken(rawToken: string): string | null {
  const parts = rawToken.split('.');
  if (parts.length !== 2) return null;
  const [tokenId, sigHex] = parts;
  if (!tokenId || !sigHex) return null;
  const expectedHex = crypto.createHmac('sha256', SESSION_SECRET).update(tokenId).digest('hex');
  try {
    const a = Buffer.from(sigHex, 'hex');
    const b = Buffer.from(expectedHex, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    return tokenId;
  } catch {
    return null;
  }
}

export function createAdminSession(username: string): { token: string; expiresAt: number } {
  const tokenId = crypto.randomBytes(24).toString('hex');
  const expiresAt = Date.now() + SESSION_TTL_MS;
  activeSessions.set(tokenId, { username, expiresAt });
  return { token: signTokenPayload(tokenId), expiresAt };
}

export function revokeAdminSession(rawToken: string): void {
  const tokenId = verifySignedToken(rawToken);
  if (tokenId) activeSessions.delete(tokenId);
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

export function getValidSession(rawToken: string | null): { username: string; expiresAt: number } | null {
  if (!rawToken) return null;
  const tokenId = verifySignedToken(rawToken);
  if (!tokenId) return null;
  const session = activeSessions.get(tokenId);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    activeSessions.delete(tokenId);
    return null;
  }
  return session;
}

export function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOCKOUT_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) return false;
  entry.count += 1;
  return true;
}

export function resetLoginRateLimit(ip: string): void {
  loginAttempts.delete(ip);
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const session = getValidSession(token);
  if (!session) {
    res.status(401).json({ error: 'Unauthorized. Please sign in as admin.' });
    return;
  }
  (req as Request & { adminUser?: string }).adminUser = session.username;
  next();
}

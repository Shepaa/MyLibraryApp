import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'crypto';

const KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, KEYLEN).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expected] = parts;
  const candidate = scryptSync(password, salt, KEYLEN);
  const expectedBuf = Buffer.from(expected, 'hex');
  if (candidate.length !== expectedBuf.length) return false;
  return timingSafeEqual(candidate, expectedBuf);
}

export function sha256(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

export function comparePassword(password: string, stored: string): boolean {
  return verifyPassword(password, stored);
}

export function hashToken(token: string): string {
  return sha256(token);
}

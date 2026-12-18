/**
 * Security Service: login lockout, device tracking, OTP, extra fraud signals
 */
import crypto from 'crypto';
import { redisClient } from '../config/redis';
import { prisma } from '../config/database';
import { config } from '../config';

const sha = (v: string) => crypto.createHash('sha256').update(v).digest('hex');
const safe = async <T>(fn: () => Promise<T>, fallback: T): Promise<T> => {
  try { return await fn(); } catch { return fallback; }
};

export const MAX_FAILED_LOGINS = 5;

export const loginGuard = {
  async isLocked(email: string): Promise<boolean> {
    const n = await safe(() => redisClient.get(`fl:${email}`), null);
    return Number(n || 0) >= MAX_FAILED_LOGINS;
  },
  async fail(email: string): Promise<number> {
    return safe(async () => {
      const k = `fl:${email}`;
      const n = await redisClient.incr(k);
      if (n === 1) await redisClient.expire(k, 15 * 60);
      return n;
    }, 0);
  },
  async clear(email: string): Promise<void> {
    await safe(() => redisClient.del(`fl:${email}`), 0);
  },
};

/** Returns true if this device is new for a user who already had other devices. */
export async function trackDevice(userId: string, userAgent = 'unknown'): Promise<boolean> {
  return safe(async () => {
    const key = `dev:${userId}`;
    const known = await redisClient.scard(key);
    const isMember = await redisClient.sismember(key, sha(userAgent));
    if (isMember) return false;
    await redisClient.sadd(key, sha(userAgent));
    if (known > 0) {
      await redisClient.setex(`newdev:${userId}`, 3600, '1'); // raises transfer risk for 1h
      return true;
    }
    return false;
  }, false);
}

export const otp = {
  async issue(userId: string): Promise<string> {
    const code = crypto.randomInt(100000, 1000000).toString();
    await redisClient.setex(`otp:${userId}`, config.security.otpExpiryMinutes * 60, sha(code));
    return code;
  },
  async verify(userId: string, code: string): Promise<boolean> {
    const stored = await safe(() => redisClient.get(`otp:${userId}`), null);
    if (!stored || stored !== sha(String(code))) return false;
    await redisClient.del(`otp:${userId}`);
    return true;
  },
};

/** Extra fraud rules: new device, new recipient, statistical anomaly (z-score). */
export async function extraRiskSignals(
  userId: string,
  senderWalletId: string,
  receiverWalletId: string,
  amount: number
): Promise<{ score: number; reasons: string[] }> {
  let score = 0;
  const reasons: string[] = [];

  if (await safe(() => redisClient.get(`newdev:${userId}`), null)) {
    score += 15; reasons.push('Login from a new device in the last hour');
  }

  const prior = await prisma.transaction.count({
    where: { senderWalletId, receiverWalletId, status: 'COMPLETED' },
  });
  if (prior === 0) { score += 15; reasons.push('First transfer to this recipient'); }

  const hist = await prisma.transaction.findMany({
    where: { senderWalletId, type: 'TRANSFER', status: 'COMPLETED' },
    select: { amount: true }, orderBy: { createdAt: 'desc' }, take: 50,
  });
  if (hist.length >= 5) {
    const xs = hist.map((h: any) => Number(h.amount));
    const mean = xs.reduce((a: number, b: number) => a + b, 0) / xs.length;
    const sd = Math.sqrt(xs.reduce((a: number, b: number) => a + (b - mean) ** 2, 0) / xs.length) || mean * 0.1 || 1;
    const z = (amount - mean) / sd;
    if (z > 3) { score += 30; reasons.push(`Anomalous amount (z-score ${z.toFixed(1)} vs your history)`); }
  }
  return { score, reasons };
}

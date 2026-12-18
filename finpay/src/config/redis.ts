/**
 * Redis Client Configuration
 */

import Redis from 'ioredis';
import { config } from './index';
import { logger } from './logger';

const redisOptions = {
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
  db: config.redis.db,
  tls: config.redis.tls,
  retryStrategy: (times: number) => Math.min(times * 50, 2000),
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: false,
};

export const redisClient = new Redis(redisOptions as any);

redisClient.on('connect', () => logger.info('✅ Redis connected'));
redisClient.on('error', (err: Error) => logger.error('Redis error', { error: err.message }));
redisClient.on('close', () => logger.warn('Redis connection closed'));

export const cache = {
  get: async <T>(key: string): Promise<T | null> => {
    try {
      const value = await redisClient.get(key);
      return value ? JSON.parse(value) : null;
    } catch { return null; }
  },
  set: async (key: string, value: unknown, ttlSeconds?: number): Promise<void> => {
    try {
      const s = JSON.stringify(value);
      if (ttlSeconds) await redisClient.setex(key, ttlSeconds, s);
      else await redisClient.set(key, s);
    } catch (e) { logger.error(`Cache SET error: ${key}`, { e }); }
  },
  del: async (...keys: string[]): Promise<void> => {
    try { if (keys.length) await redisClient.del(...keys); } catch {}
  },
  exists: async (key: string): Promise<boolean> => {
    try { return (await redisClient.exists(key)) === 1; } catch { return false; }
  },
  incr: async (key: string, ttlSeconds?: number): Promise<number> => {
    try {
      const count = await redisClient.incr(key);
      if (count === 1 && ttlSeconds) await redisClient.expire(key, ttlSeconds);
      return count;
    } catch { return 0; }
  },
  flush: async (): Promise<void> => { await redisClient.flushdb(); },
};

export const CacheKeys = {
  user: (id: string) => `user:${id}`,
  userByEmail: (email: string) => `user:email:${email}`,
  wallet: (id: string) => `wallet:${id}`,
  walletByUser: (userId: string) => `wallet:user:${userId}`,
  transaction: (id: string) => `txn:${id}`,
  transactions: (walletId: string, page: number) => `txns:${walletId}:page:${page}`,
  dashboard: () => 'admin:dashboard',
  fraudCheck: (walletId: string) => `fraud:wallet:${walletId}`,
  notifications: (userId: string) => `notifications:${userId}`,
  refreshToken: (userId: string) => `refresh:${userId}`,
  blacklist: (token: string) => `blacklist:${token}`,
  rateLimit: (ip: string) => `rate:${ip}`,
  otp: (userId: string) => `otp:${userId}`,
};

export const CacheTTL = {
  SHORT: 60, MEDIUM: 300, LONG: 3600,
  DAY: 86400, WEEK: 604800, OTP: 600, REFRESH: 604800,
};

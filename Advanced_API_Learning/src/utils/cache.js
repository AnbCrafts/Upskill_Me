import { getRedis } from '../config/redis.js';
import { logger } from './logger.js';

export async function cacheGet(key) {
  const redis = getRedis();
  if (!redis) return null;

  try {
    const raw = await redis.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    logger.warn({ err, key }, 'Redis cacheGet failed');
    return null;
  }
}

export async function cacheSet(key, value, ttlSeconds = 60) {
  const redis = getRedis();
  if (!redis) return;

  try {
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch (err) {
    logger.warn({ err, key }, 'Redis cacheSet failed');
  }
}

export async function cacheDel(...keys) {
  const redis = getRedis();
  if (!redis || keys.length === 0) return;

  try {
    await redis.del(...keys);
  } catch (err) {
    logger.warn({ err, keys }, 'Redis cacheDel failed');
  }
}
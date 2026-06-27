import redis from '../config/redis.js';

export const cacheGet = async (key) => {
  const data = await redis.get(key);
  return data ? JSON.parse(data) : null;
};

export const cacheSet = async (key, value, ttl) => {
  await redis.set(key, JSON.stringify(value), 'EX', ttl);
};

export const cacheDel = async (...keys) => {
  if (keys.length) await redis.del(...keys);
};

export const cacheRemember = async (key, ttl, fn) => {
  const cached = await cacheGet(key);
  if (cached !== null) return cached;
  const value = await fn();
  await cacheSet(key, value, ttl);
  return value;
};

export const cacheDeletePattern = async (pattern) => {
  const keys = await redis.keys(pattern);
  if (keys.length) await redis.del(...keys);
};

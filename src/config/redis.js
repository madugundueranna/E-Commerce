import Redis from 'ioredis';

// Shared client for cache / rate-limiting (maxRetriesPerRequest must NOT be null here)
const redis = new Redis(process.env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  lazyConnect: true,
});

// Dedicated client for BullMQ — workers require maxRetriesPerRequest: null
export const bullRedis = new Redis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

const onError = (label) => (err) => {
  if (process.env.NODE_ENV !== 'test') console.error(`Redis [${label}] error:`, err.message);
};

redis.on('error', onError('shared'));
bullRedis.on('error', onError('bull'));

export default redis;

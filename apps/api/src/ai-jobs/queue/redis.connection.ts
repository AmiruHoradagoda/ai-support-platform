import IORedis from 'ioredis';

export function createRedisConnection(mode: 'producer' | 'worker') {
  const redisUrl = process.env.REDIS_URL;

  if (!redisUrl) {
    throw new Error('REDIS_URL is required');
  }

  const connection = new IORedis(redisUrl, {
    maxRetriesPerRequest: mode === 'worker' ? null : 1,

    enableOfflineQueue: mode === 'worker',
  });

  connection.on('error', () => {
    console.error('Redis connection error');
  });

  return connection;
}

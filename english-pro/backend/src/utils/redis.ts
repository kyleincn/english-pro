import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

// 检查 Redis 是否启用
const REDIS_ENABLED = process.env.REDIS_ENABLED !== 'false';

// Redis客户端配置
let redis: Redis | null = null;
let redisConnected = false;

if (REDIS_ENABLED) {
  try {
    redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD || undefined,
      retryStrategy: (times) => {
        if (times > 3) {
          console.warn('⚠️ Redis connection failed after 3 retries, disabling Redis...');
          redisConnected = false;
          return null; // 停止重试
        }
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      maxRetriesPerRequest: 3,
      lazyConnect: true, // 延迟连接，避免启动时阻塞
      connectTimeout: 5000
    });

    // 连接事件
    redis.on('connect', () => {
      console.log('✅ Redis connected successfully');
      redisConnected = true;
    });

    redis.on('error', (err) => {
      if (!redisConnected) {
        console.warn('⚠️ Redis not available, running without cache...');
      }
    });

    // 尝试连接
    redis.connect().catch(() => {
      console.warn('⚠️ Redis connection failed, cache features disabled');
      redisConnected = false;
    });
  } catch (error) {
    console.warn('⚠️ Redis initialization failed:', error);
    redisConnected = false;
  }
} else {
  console.log('ℹ️ Redis is disabled by configuration');
}

// 检查 Redis 是否可用
const isRedisAvailable = (): boolean => {
  return redis !== null && redisConnected && redis.status === 'ready';
};

// 复习队列相关操作
export const reviewQueue = {
  // 添加单词到复习队列
  addToQueue: async (userId: number, wordId: number, reviewAt: Date): Promise<void> => {
    if (!isRedisAvailable()) return;
    const key = `review:queue:${userId}`;
    const score = reviewAt.getTime();
    await redis!.zadd(key, score, wordId.toString());
  },

  // 获取待复习的单词ID列表
  getDueWords: async (userId: number, limit: number = 50): Promise<string[]> => {
    if (!isRedisAvailable()) return [];
    const key = `review:queue:${userId}`;
    const now = Date.now();
    return await redis!.zrangebyscore(key, 0, now, 'LIMIT', 0, limit);
  },

  // 获取待复习数量
  getDueCount: async (userId: number): Promise<number> => {
    if (!isRedisAvailable()) return 0;
    const key = `review:queue:${userId}`;
    const now = Date.now();
    return await redis!.zcount(key, 0, now);
  },

  // 从队列中移除单词
  removeFromQueue: async (userId: number, wordId: number): Promise<void> => {
    if (!isRedisAvailable()) return;
    const key = `review:queue:${userId}`;
    await redis!.zrem(key, wordId.toString());
  },

  // 获取未来复习计划
  getReviewPlan: async (userId: number): Promise<{ wordId: string; reviewAt: number }[]> => {
    if (!isRedisAvailable()) return [];
    const key = `review:queue:${userId}`;
    const items = await redis!.zrange(key, 0, -1, 'WITHSCORES');
    const plan: { wordId: string; reviewAt: number }[] = [];
    for (let i = 0; i < items.length; i += 2) {
      plan.push({ wordId: items[i], reviewAt: parseInt(items[i + 1]) });
    }
    return plan;
  }
};

// 缓存相关操作
export const cache = {
  // 设置缓存
  set: async (key: string, value: any, ttlSeconds?: number): Promise<void> => {
    if (!isRedisAvailable()) return;
    const serialized = JSON.stringify(value);
    if (ttlSeconds) {
      await redis!.setex(key, ttlSeconds, serialized);
    } else {
      await redis!.set(key, serialized);
    }
  },

  // 获取缓存
  get: async <T = any>(key: string): Promise<T | null> => {
    if (!isRedisAvailable()) return null;
    const value = await redis!.get(key);
    if (!value) return null;
    try {
      return JSON.parse(value) as T;
    } catch {
      return value as unknown as T;
    }
  },

  // 删除缓存
  del: async (key: string): Promise<void> => {
    if (!isRedisAvailable()) return;
    await redis!.del(key);
  },

  // 检查键是否存在
  exists: async (key: string): Promise<boolean> => {
    if (!isRedisAvailable()) return false;
    const result = await redis!.exists(key);
    return result === 1;
  }
};

// 学习统计缓存
export const statsCache = {
  // 获取用户学习统计
  getUserStats: async (userId: number): Promise<any | null> => {
    return await cache.get(`stats:user:${userId}`);
  },

  // 设置用户学习统计
  setUserStats: async (userId: number, stats: any, ttlSeconds: number = 300): Promise<void> => {
    await cache.set(`stats:user:${userId}`, stats, ttlSeconds);
  },

  // 清除用户统计缓存
  clearUserStats: async (userId: number): Promise<void> => {
    await cache.del(`stats:user:${userId}`);
  }
};

export default redis;

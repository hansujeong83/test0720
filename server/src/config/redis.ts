import { createClient, RedisClientType } from 'redis';

let redisClient: RedisClientType;

export const connectRedis = async (): Promise<void> => {
  try {
    const redisConfig = {
      socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
      },
      password: process.env.REDIS_PASSWORD || undefined,
    };

    redisClient = createClient(redisConfig);

    redisClient.on('error', (error) => {
      console.error('❌ Redis 클라이언트 오류:', error);
    });

    redisClient.on('connect', () => {
      console.log('✅ Redis 연결 시도 중...');
    });

    redisClient.on('ready', () => {
      console.log('✅ Redis 연결 준비 완료');
    });

    redisClient.on('end', () => {
      console.log('⚠️ Redis 연결 종료');
    });

    redisClient.on('reconnecting', () => {
      console.log('🔄 Redis 재연결 중...');
    });

    await redisClient.connect();
    console.log('✅ Redis 데이터베이스 연결 성공');

    // Test the connection
    await redisClient.ping();
    console.log('✅ Redis ping 테스트 성공');

  } catch (error) {
    console.error('❌ Redis 연결 실패:', error);
    // Redis is not critical for the application to start
    // So we'll log the error but not throw it
    console.log('⚠️ Redis 없이 서버를 계속 실행합니다.');
  }
};

export const getRedisClient = (): RedisClientType => {
  if (!redisClient) {
    throw new Error('Redis client not initialized. Call connectRedis first.');
  }
  return redisClient;
};

// Cache utility functions
export const cacheSet = async (key: string, value: any, expireInSeconds?: number): Promise<void> => {
  try {
    if (!redisClient || !redisClient.isReady) {
      console.log('Redis not available, skipping cache set');
      return;
    }

    const serializedValue = JSON.stringify(value);
    
    if (expireInSeconds) {
      await redisClient.setEx(key, expireInSeconds, serializedValue);
    } else {
      await redisClient.set(key, serializedValue);
    }
  } catch (error) {
    console.error('Cache set error:', error);
  }
};

export const cacheGet = async (key: string): Promise<any | null> => {
  try {
    if (!redisClient || !redisClient.isReady) {
      console.log('Redis not available, skipping cache get');
      return null;
    }

    const value = await redisClient.get(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error('Cache get error:', error);
    return null;
  }
};

export const cacheDel = async (key: string): Promise<void> => {
  try {
    if (!redisClient || !redisClient.isReady) {
      console.log('Redis not available, skipping cache delete');
      return;
    }

    await redisClient.del(key);
  } catch (error) {
    console.error('Cache delete error:', error);
  }
};

export const cacheExists = async (key: string): Promise<boolean> => {
  try {
    if (!redisClient || !redisClient.isReady) {
      return false;
    }

    const exists = await redisClient.exists(key);
    return exists === 1;
  } catch (error) {
    console.error('Cache exists error:', error);
    return false;
  }
};

// Session management
export const setSession = async (sessionId: string, userData: any, expireInSeconds: number = 604800): Promise<void> => {
  await cacheSet(`session:${sessionId}`, userData, expireInSeconds);
};

export const getSession = async (sessionId: string): Promise<any | null> => {
  return await cacheGet(`session:${sessionId}`);
};

export const deleteSession = async (sessionId: string): Promise<void> => {
  await cacheDel(`session:${sessionId}`);
};

// API rate limiting
export const incrementApiCall = async (key: string, windowInSeconds: number): Promise<number> => {
  try {
    if (!redisClient || !redisClient.isReady) {
      return 1; // Allow request if Redis is not available
    }

    const current = await redisClient.incr(key);
    if (current === 1) {
      await redisClient.expire(key, windowInSeconds);
    }
    return current;
  } catch (error) {
    console.error('API rate limit error:', error);
    return 1; // Allow request on error
  }
};

export const closeRedis = async (): Promise<void> => {
  try {
    if (redisClient) {
      await redisClient.quit();
      console.log('Redis connection closed');
    }
  } catch (error) {
    console.error('Redis close error:', error);
  }
};
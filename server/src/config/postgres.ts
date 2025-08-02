import { Pool, PoolClient } from 'pg';

let pool: Pool;

export const connectPostgreSQL = async (): Promise<void> => {
  try {
    pool = new Pool({
      host: process.env.POSTGRES_HOST || 'localhost',
      port: parseInt(process.env.POSTGRES_PORT || '5432'),
      database: process.env.POSTGRES_DB || 'slostonly1_db',
      user: process.env.POSTGRES_USER || 'postgres',
      password: process.env.POSTGRES_PASSWORD || 'password123',
      max: 20, // maximum number of clients in the pool
      idleTimeoutMillis: 30000, // close idle clients after 30 seconds
      connectionTimeoutMillis: 2000, // return an error after 2 seconds if connection could not be established
    });

    // Test the connection
    const client = await pool.connect();
    console.log('✅ PostgreSQL 데이터베이스 연결 성공');
    
    // Create tables if they don't exist
    await createTables(client);
    
    client.release();
  } catch (error) {
    console.error('❌ PostgreSQL 연결 실패:', error);
    // 개발 환경에서는 에러를 throw하지 않음
    if (process.env.NODE_ENV === 'production') {
      throw error;
    }
  }
};

export const getPool = (): Pool => {
  if (!pool) {
    throw new Error('PostgreSQL pool not initialized. Call connectPostgreSQL first.');
  }
  return pool;
};

const createTables = async (client: PoolClient): Promise<void> => {
  try {
    // Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255),
        name VARCHAR(100) NOT NULL,
        role VARCHAR(20) DEFAULT 'parent',
        profile_image_url TEXT,
        phone VARCHAR(20),
        is_verified BOOLEAN DEFAULT false,
        oauth_provider VARCHAR(50),
        oauth_id VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_login_at TIMESTAMP,
        is_active BOOLEAN DEFAULT true
      );
    `);

    // Children table
    await client.query(`
      CREATE TABLE IF NOT EXISTS children (
        id SERIAL PRIMARY KEY,
        parent_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        birth_date DATE,
        gender VARCHAR(10),
        diagnosis TEXT[], -- ADHD, ASD, HSP 등
        learning_style VARCHAR(50),
        interests TEXT[],
        profile_image_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        is_active BOOLEAN DEFAULT true
      );
    `);

    // Coaching sessions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS coaching_sessions (
        id SERIAL PRIMARY KEY,
        child_id INTEGER REFERENCES children(id) ON DELETE CASCADE,
        session_type VARCHAR(50) NOT NULL, -- 'emotion_coaching', 'learning_support', etc.
        duration_minutes INTEGER,
        emotion_before VARCHAR(50),
        emotion_after VARCHAR(50),
        topics_covered TEXT[],
        ai_insights JSONB,
        parent_notes TEXT,
        session_rating INTEGER CHECK (session_rating >= 1 AND session_rating <= 5),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP
      );
    `);

    // Progress tracking table
    await client.query(`
      CREATE TABLE IF NOT EXISTS progress_records (
        id SERIAL PRIMARY KEY,
        child_id INTEGER REFERENCES children(id) ON DELETE CASCADE,
        metric_type VARCHAR(50) NOT NULL, -- 'emotional_intelligence', 'attention_span', etc.
        metric_value DECIMAL(5,2) NOT NULL,
        measurement_date DATE DEFAULT CURRENT_DATE,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // API usage logs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS api_usage_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        api_endpoint VARCHAR(255) NOT NULL,
        method VARCHAR(10) NOT NULL,
        status_code INTEGER,
        response_time_ms INTEGER,
        ip_address INET,
        user_agent TEXT,
        request_body_size INTEGER,
        response_body_size INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Government API data cache table
    await client.query(`
      CREATE TABLE IF NOT EXISTS gov_api_cache (
        id SERIAL PRIMARY KEY,
        api_source VARCHAR(100) NOT NULL, -- 'rural_development', 'tourism_foundation', etc.
        cache_key VARCHAR(255) NOT NULL,
        data JSONB NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(api_source, cache_key)
      );
    `);

    // Create indexes for better performance
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_users_oauth ON users(oauth_provider, oauth_id);
      CREATE INDEX IF NOT EXISTS idx_children_parent ON children(parent_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_child ON coaching_sessions(child_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_date ON coaching_sessions(created_at);
      CREATE INDEX IF NOT EXISTS idx_progress_child ON progress_records(child_id);
      CREATE INDEX IF NOT EXISTS idx_progress_date ON progress_records(measurement_date);
      CREATE INDEX IF NOT EXISTS idx_api_logs_user ON api_usage_logs(user_id);
      CREATE INDEX IF NOT EXISTS idx_api_logs_date ON api_usage_logs(created_at);
      CREATE INDEX IF NOT EXISTS idx_gov_cache_expires ON gov_api_cache(expires_at);
    `);

    // Create trigger for updated_at
    await client.query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ language 'plpgsql';
    `);

    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_users_updated_at') THEN
          CREATE TRIGGER update_users_updated_at
            BEFORE UPDATE ON users
            FOR EACH ROW
            EXECUTE FUNCTION update_updated_at_column();
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_children_updated_at') THEN
          CREATE TRIGGER update_children_updated_at
            BEFORE UPDATE ON children
            FOR EACH ROW
            EXECUTE FUNCTION update_updated_at_column();
        END IF;
      END $$;
    `);

    console.log('✅ PostgreSQL 테이블 생성/확인 완료');
  } catch (error) {
    console.error('❌ PostgreSQL 테이블 생성 실패:', error);
    throw error;
  }
};

export const closeConnection = async (): Promise<void> => {
  if (pool) {
    await pool.end();
    console.log('PostgreSQL connection pool closed');
  }
};
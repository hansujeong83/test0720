import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import dotenv from 'dotenv';

// Import configurations and middleware
import { connectPostgreSQL } from './config/postgres';
import { connectMongoDB } from './config/mongodb';
import { connectRedis } from './config/redis';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { auth } from './middleware/auth';

// Import routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import childRoutes from './routes/children';
import coachRoutes from './routes/coach';
import analyticsRoutes from './routes/analytics';
import apiRoutes from './routes/api';

// Load environment variables
dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;

// Global middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

app.use(cors({
  origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  credentials: true,
}));

app.use(compression());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'), // limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api', limiter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    version: process.env.npm_package_version || '1.0.0'
  });
});

// 루트 경로에 테스트 페이지 추가
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="ko">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>슬로스트온니원 - API 서버</title>
        <style>
            body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 10px; text-align: center; }
            .endpoint { background: #f8f9fa; padding: 15px; margin: 10px 0; border-radius: 8px; border-left: 4px solid #007bff; }
            .method { display: inline-block; padding: 4px 8px; border-radius: 4px; color: white; font-weight: bold; margin-right: 10px; }
            .get { background: #28a745; }
            .post { background: #007bff; }
            .put { background: #ffc107; color: black; }
            .delete { background: #dc3545; }
            button { background: #007bff; color: white; border: none; padding: 10px 15px; border-radius: 5px; cursor: pointer; margin: 5px; }
            button:hover { background: #0056b3; }
            #result { background: #f8f9fa; padding: 15px; margin: 10px 0; border-radius: 8px; white-space: pre-wrap; }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>🚀 슬로스트온니원 API 서버</h1>
            <p>서버 상태: <strong>정상 운영 중</strong></p>
            <p>환경: ${process.env.NODE_ENV} | 포트: ${process.env.PORT || 5000}</p>
        </div>

        <h2>📋 API 엔드포인트 목록</h2>
        
        <div class="endpoint">
            <span class="method get">GET</span>
            <strong>/health</strong> - 서버 상태 확인
            <button onclick="testAPI('/health', 'GET')">테스트</button>
        </div>

        <div class="endpoint">
            <span class="method post">POST</span>
            <strong>/api/v1/auth/register</strong> - 회원가입
            <button onclick="testRegister()">테스트</button>
        </div>

        <div class="endpoint">
            <span class="method post">POST</span>
            <strong>/api/v1/auth/login</strong> - 로그인
            <button onclick="testLogin()">테스트</button>
        </div>

        <div class="endpoint">
            <span class="method get">GET</span>
            <strong>/api/v1/users/profile</strong> - 사용자 프로필 (인증 필요)
        </div>

        <div class="endpoint">
            <span class="method get">GET</span>
            <strong>/api/v1/children</strong> - 아이 목록 조회 (인증 필요)
        </div>

        <div class="endpoint">
            <span class="method post">POST</span>
            <strong>/api/v1/coach/session/start</strong> - AI 코칭 세션 시작 (인증 필요)
        </div>

        <h2>🧪 API 테스트 결과</h2>
        <div id="result">여기에 테스트 결과가 표시됩니다.</div>

        <script>
            function testAPI(url, method = 'GET', body = null) {
                const options = {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json',
                    }
                };
                
                if (body) {
                    options.body = JSON.stringify(body);
                }

                fetch(url, options)
                    .then(response => response.json())
                    .then(data => {
                        document.getElementById('result').textContent = 
                            'URL: ' + url + '\\n' +
                            'Method: ' + method + '\\n' +
                            'Response: ' + JSON.stringify(data, null, 2);
                    })
                    .catch(error => {
                        document.getElementById('result').textContent = 
                            'URL: ' + url + '\\n' +
                            'Error: ' + error.message;
                    });
            }

            function testRegister() {
                const testData = {
                    email: 'test' + Date.now() + '@example.com',
                    password: 'Test123!@#',
                    name: '테스트 사용자',
                    phone: '010-1234-5678'
                };
                testAPI('/api/v1/auth/register', 'POST', testData);
            }

            function testLogin() {
                const testData = {
                    email: 'test@example.com',
                    password: 'Test123!@#'
                };
                testAPI('/api/v1/auth/login', 'POST', testData);
            }
        </script>
    </body>
    </html>
  `);
});

// API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', auth, userRoutes);
app.use('/api/v1/children', auth, childRoutes);
app.use('/api/v1/coach', auth, coachRoutes);
app.use('/api/v1/analytics', auth, analyticsRoutes);
app.use('/api/v1', auth, apiRoutes);

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Join user to their personal room
  socket.on('join', (userId: string) => {
    socket.join(`user_${userId}`);
    console.log(`User ${userId} joined their room`);
  });

  // Handle AI coaching session
  socket.on('coaching_session', (data) => {
    console.log('Coaching session data:', data);
    // Process coaching session and emit response
    socket.emit('coaching_response', {
      message: 'AI 코치가 응답하고 있습니다...',
      timestamp: new Date().toISOString()
    });
  });

  // Handle real-time analytics
  socket.on('request_analytics', (userId: string) => {
    // Send real-time analytics data
    socket.emit('analytics_update', {
      userId,
      data: {
        sessionsToday: 5,
        emotionalProgress: 85,
        learningMetrics: {
          attention: 78,
          engagement: 92,
          comprehension: 88
        }
      },
      timestamp: new Date().toISOString()
    });
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
  });
});

// Error handling middleware (must be last)
app.use(notFound);
app.use(errorHandler);

// Database connections
async function startServer() {
  // 데이터베이스 연결 시도 (개발 환경에서는 스킵)
  if (process.env.NODE_ENV === 'production') {
    try {
      await connectPostgreSQL();
      console.log('✅ PostgreSQL 연결 성공');
    } catch (error) {
      console.warn('⚠️ PostgreSQL 연결 실패, 일부 기능이 제한됩니다:', (error as Error).message);
    }

    try {
      await connectMongoDB();
      console.log('✅ MongoDB 연결 성공');
    } catch (error) {
      console.warn('⚠️ MongoDB 연결 실패, 일부 기능이 제한됩니다:', (error as Error).message);
    }
  } else {
    console.log('⚠️ 개발 환경에서 데이터베이스 연결 스킵');
  }

  // Redis 연결은 개발 환경에서 스킵
  if (process.env.NODE_ENV === 'production') {
    try {
      await connectRedis();
      console.log('✅ Redis 연결 성공');
    } catch (error) {
      console.warn('⚠️ Redis 연결 실패, 일부 기능이 제한됩니다:', (error as Error).message);
    }
  } else {
    console.log('⚠️ 개발 환경에서 Redis 연결 스킵');
  }

  // Start server
  httpServer.listen(PORT, () => {
    console.log(`
🚀 슬로스트온니원 서버 시작됨!
📍 환경: ${process.env.NODE_ENV}
🌐 포트: ${PORT}
🔗 URL: http://localhost:${PORT}
📊 헬스체크: http://localhost:${PORT}/health
🎯 API: http://localhost:${PORT}/api/v1
    `);
  });
}

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  httpServer.close(() => {
    console.log('Server closed.');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down gracefully...');
  httpServer.close(() => {
    console.log('Server closed.');
    process.exit(0);
  });
});

startServer();

export { app, io };
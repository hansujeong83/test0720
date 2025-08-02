import { Response } from 'express';
import { validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { AuthRequest } from '../middleware/auth';
import { getPool } from '../config/postgres';
import { setSession, deleteSession } from '../config/redis';

// 토큰 생성 유틸리티
const generateTokens = (user: any) => {
  const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  const accessToken = jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      sessionId
    },
    process.env.JWT_SECRET as string,
    { expiresIn: process.env.JWT_EXPIRE || '7d' } as SignOptions
  );

  const refreshToken = jwt.sign(
    {
      id: user.id,
      sessionId
    },
    process.env.JWT_REFRESH_SECRET as string,
    { expiresIn: process.env.JWT_REFRESH_EXPIRE || '30d' } as SignOptions
  );

  return { accessToken, refreshToken, sessionId };
};

// @desc    사용자 등록
export const register = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        success: false,
        message: '입력 데이터를 확인해주세요.',
        errors: errors.array()
      });
      return;
    }

    const { email, password, name, phone } = req.body;
    const pool = getPool();

    // 이메일 중복 확인
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      res.status(400).json({
        success: false,
        message: '이미 사용 중인 이메일입니다.',
        code: 'EMAIL_ALREADY_EXISTS'
      });
      return;
    }

    // 비밀번호 해싱
    const saltRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 사용자 생성
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, name, phone, role, is_verified)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, email, name, phone, role, created_at`,
      [email, passwordHash, name, phone, 'parent', false]
    );

    const newUser = result.rows[0];

    // 토큰 생성 및 세션 저장
    const { accessToken, refreshToken, sessionId } = generateTokens(newUser);
    
    await setSession(sessionId, {
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
      loginTime: new Date().toISOString()
    });

    res.status(201).json({
      success: true,
      message: '회원가입이 완료되었습니다.',
      data: {
        user: {
          id: newUser.id,
          email: newUser.email,
          name: newUser.name,
          phone: newUser.phone,
          role: newUser.role,
          createdAt: newUser.created_at
        },
        tokens: {
          accessToken,
          refreshToken
        }
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: '회원가입 처리 중 오류가 발생했습니다.',
      code: 'REGISTRATION_ERROR'
    });
  }
};

// @desc    사용자 로그인
export const login = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        success: false,
        message: '입력 데이터를 확인해주세요.',
        errors: errors.array()
      });
      return;
    }

    const { email, password } = req.body;
    const pool = getPool();

    // 사용자 조회
    const result = await pool.query(
      `SELECT id, email, password_hash, name, phone, role, is_verified, is_active
       FROM users 
       WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      res.status(401).json({
        success: false,
        message: '이메일 또는 비밀번호가 잘못되었습니다.',
        code: 'INVALID_CREDENTIALS'
      });
      return;
    }

    const user = result.rows[0];

    // 계정 활성화 확인
    if (!user.is_active) {
      res.status(401).json({
        success: false,
        message: '비활성화된 계정입니다.',
        code: 'ACCOUNT_DISABLED'
      });
      return;
    }

    // 비밀번호 확인
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        message: '이메일 또는 비밀번호가 잘못되었습니다.',
        code: 'INVALID_CREDENTIALS'
      });
      return;
    }

    // 마지막 로그인 시간 업데이트
    await pool.query(
      'UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1',
      [user.id]
    );

    // 토큰 생성 및 세션 저장
    const { accessToken, refreshToken, sessionId } = generateTokens(user);
    
    await setSession(sessionId, {
      userId: user.id,
      email: user.email,
      role: user.role,
      loginTime: new Date().toISOString()
    });

    res.json({
      success: true,
      message: '로그인이 완료되었습니다.',
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          role: user.role,
          isVerified: user.is_verified
        },
        tokens: {
          accessToken,
          refreshToken
        }
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: '로그인 처리 중 오류가 발생했습니다.',
      code: 'LOGIN_ERROR'
    });
  }
};

// @desc    사용자 로그아웃
export const logout = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.user?.sessionId) {
      await deleteSession(req.user.sessionId);
    }

    res.json({
      success: true,
      message: '로그아웃이 완료되었습니다.'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: '로그아웃 처리 중 오류가 발생했습니다.',
      code: 'LOGOUT_ERROR'
    });
  }
};

// 나머지 컨트롤러 함수들은 실제 구현에서 추가...
export const refreshToken = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const forgotPassword = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const resetPassword = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const verifyEmail = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const googleAuth = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const googleCallback = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const kakaoAuth = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const kakaoCallback = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};
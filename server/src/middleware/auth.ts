import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getSession } from '../config/redis';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    role: string;
    sessionId: string;
  };
}

export const auth = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      res.status(401).json({
        success: false,
        message: '액세스 토큰이 필요합니다.',
        code: 'NO_TOKEN'
      });
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    // Check if session exists in Redis
    const sessionData = await getSession(decoded.sessionId);
    
    if (!sessionData) {
      res.status(401).json({
        success: false,
        message: '세션이 만료되었습니다. 다시 로그인해주세요.',
        code: 'SESSION_EXPIRED'
      });
      return;
    }

    // Validate session data
    if (sessionData.userId !== decoded.id || sessionData.email !== decoded.email) {
      res.status(401).json({
        success: false,
        message: '유효하지 않은 세션입니다.',
        code: 'INVALID_SESSION'
      });
      return;
    }

    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
      sessionId: decoded.sessionId
    };

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        success: false,
        message: '유효하지 않은 토큰입니다.',
        code: 'INVALID_TOKEN'
      });
      return;
    }

    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        success: false,
        message: '토큰이 만료되었습니다.',
        code: 'TOKEN_EXPIRED'
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: '인증 처리 중 오류가 발생했습니다.',
      code: 'AUTH_ERROR'
    });
  }
};

export const requireRole = (roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: '인증이 필요합니다.',
        code: 'AUTHENTICATION_REQUIRED'
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: '이 작업을 수행할 권한이 없습니다.',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
      return;
    }

    next();
  };
};

export const optionalAuth = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      next();
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    const sessionData = await getSession(decoded.sessionId);

    if (sessionData && sessionData.userId === decoded.id) {
      req.user = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
        sessionId: decoded.sessionId
      };
    }

    next();
  } catch (error) {
    // For optional auth, we don't want to throw errors
    next();
  }
};
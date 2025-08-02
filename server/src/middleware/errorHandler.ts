import { Request, Response, NextFunction } from 'express';

export interface CustomError extends Error {
  statusCode?: number;
  code?: string;
  details?: any;
}

export const errorHandler = (
  err: CustomError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let error = { ...err };
  error.message = err.message;

  // Log error
  console.error('Error:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString()
  });

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = '잘못된 ID 형식입니다.';
    error = { name: 'CastError', message, statusCode: 400 };
  }

  // Mongoose duplicate key
  if (err.name === 'MongoServerError' && (err as any).code === 11000) {
    const message = '중복된 데이터입니다.';
    error = { name: 'DuplicateError', message, statusCode: 400 };
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values((err as any).errors).map((val: any) => val.message).join(', ');
    error = { name: 'ValidationError', message, statusCode: 400 };
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    const message = '유효하지 않은 토큰입니다.';
    error = { name: 'JsonWebTokenError', message, statusCode: 401 };
  }

  if (err.name === 'TokenExpiredError') {
    const message = '토큰이 만료되었습니다.';
    error = { name: 'TokenExpiredError', message, statusCode: 401 };
  }

  // PostgreSQL errors
  if (err.name === 'error' && (err as any).code) {
    switch ((err as any).code) {
      case '23505': // unique_violation
        error = { 
          name: 'UniqueViolation', 
          message: '중복된 데이터입니다.', 
          statusCode: 400 
        };
        break;
      case '23503': // foreign_key_violation
        error = { 
          name: 'ForeignKeyViolation', 
          message: '참조 무결성 위반입니다.', 
          statusCode: 400 
        };
        break;
      case '23502': // not_null_violation
        error = { 
          name: 'NotNullViolation', 
          message: '필수 필드가 누락되었습니다.', 
          statusCode: 400 
        };
        break;
      default:
        error = { 
          name: 'DatabaseError', 
          message: '데이터베이스 오류가 발생했습니다.', 
          statusCode: 500 
        };
    }
  }

  const statusCode = error.statusCode || 500;
  const message = error.message || '서버 내부 오류가 발생했습니다.';

  const response: any = {
    success: false,
    message,
    code: error.name || 'INTERNAL_SERVER_ERROR'
  };

  // Include error details in development
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
    response.details = error.details;
  }

  // Include request info for debugging
  if (process.env.NODE_ENV === 'development') {
    response.request = {
      method: req.method,
      url: req.url,
      headers: req.headers,
      body: req.body,
      params: req.params,
      query: req.query
    };
  }

  res.status(statusCode).json(response);
};

export const asyncHandler = (fn: Function) => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
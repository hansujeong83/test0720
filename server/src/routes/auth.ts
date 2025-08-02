import express from 'express';
import { body } from 'express-validator';
import { asyncHandler } from '../middleware/errorHandler';
import * as authController from '../controllers/authController';

const router = express.Router();

// @route   POST /api/v1/auth/register
// @desc    사용자 등록
// @access  Public
router.post('/register', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('유효한 이메일을 입력해주세요.'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('비밀번호는 최소 8자 이상이어야 합니다.')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('비밀번호는 대소문자, 숫자, 특수문자를 포함해야 합니다.'),
  body('name')
    .notEmpty()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('이름은 2-50자 사이여야 합니다.'),
  body('phone')
    .optional()
    .isMobilePhone('ko-KR')
    .withMessage('유효한 휴대폰 번호를 입력해주세요.')
], asyncHandler(authController.register));

// @route   POST /api/v1/auth/login
// @desc    사용자 로그인
// @access  Public
router.post('/login', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('유효한 이메일을 입력해주세요.'),
  body('password')
    .notEmpty()
    .withMessage('비밀번호를 입력해주세요.')
], asyncHandler(authController.login));

// @route   POST /api/v1/auth/logout
// @desc    사용자 로그아웃
// @access  Private
router.post('/logout', asyncHandler(authController.logout));

// @route   POST /api/v1/auth/refresh
// @desc    토큰 갱신
// @access  Public
router.post('/refresh', [
  body('refreshToken')
    .notEmpty()
    .withMessage('리프레시 토큰이 필요합니다.')
], asyncHandler(authController.refreshToken));

// @route   POST /api/v1/auth/forgot-password
// @desc    비밀번호 재설정 요청
// @access  Public
router.post('/forgot-password', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('유효한 이메일을 입력해주세요.')
], asyncHandler(authController.forgotPassword));

// @route   POST /api/v1/auth/reset-password
// @desc    비밀번호 재설정
// @access  Public
router.post('/reset-password', [
  body('token')
    .notEmpty()
    .withMessage('재설정 토큰이 필요합니다.'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('비밀번호는 최소 8자 이상이어야 합니다.')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('비밀번호는 대소문자, 숫자, 특수문자를 포함해야 합니다.')
], asyncHandler(authController.resetPassword));

// @route   POST /api/v1/auth/verify-email
// @desc    이메일 인증
// @access  Public
router.post('/verify-email', [
  body('token')
    .notEmpty()
    .withMessage('인증 토큰이 필요합니다.')
], asyncHandler(authController.verifyEmail));

// @route   GET /api/v1/auth/oauth/google
// @desc    Google OAuth 로그인
// @access  Public
router.get('/oauth/google', asyncHandler(authController.googleAuth));

// @route   POST /api/v1/auth/oauth/google/callback
// @desc    Google OAuth 콜백
// @access  Public
router.post('/oauth/google/callback', [
  body('code')
    .notEmpty()
    .withMessage('인증 코드가 필요합니다.')
], asyncHandler(authController.googleCallback));

// @route   GET /api/v1/auth/oauth/kakao
// @desc    Kakao OAuth 로그인
// @access  Public
router.get('/oauth/kakao', asyncHandler(authController.kakaoAuth));

// @route   POST /api/v1/auth/oauth/kakao/callback
// @desc    Kakao OAuth 콜백
// @access  Public
router.post('/oauth/kakao/callback', [
  body('code')
    .notEmpty()
    .withMessage('인증 코드가 필요합니다.')
], asyncHandler(authController.kakaoCallback));

export default router;
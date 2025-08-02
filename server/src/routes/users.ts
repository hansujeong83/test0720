import express from 'express';
import { body, param } from 'express-validator';
import { asyncHandler } from '../middleware/errorHandler';
import * as userController from '../controllers/userController';

const router = express.Router();

// @route   GET /api/v1/users/profile
// @desc    사용자 프로필 조회
// @access  Private
router.get('/profile', asyncHandler(userController.getProfile));

// @route   PUT /api/v1/users/profile
// @desc    사용자 프로필 수정
// @access  Private
router.put('/profile', [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('이름은 2-50자 사이여야 합니다.'),
  body('phone')
    .optional()
    .isMobilePhone('ko-KR')
    .withMessage('유효한 휴대폰 번호를 입력해주세요.'),
  body('profileImageUrl')
    .optional()
    .isURL()
    .withMessage('유효한 이미지 URL을 입력해주세요.')
], asyncHandler(userController.updateProfile));

// @route   POST /api/v1/users/change-password
// @desc    비밀번호 변경
// @access  Private
router.post('/change-password', [
  body('currentPassword')
    .notEmpty()
    .withMessage('현재 비밀번호를 입력해주세요.'),
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('새 비밀번호는 최소 8자 이상이어야 합니다.')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('새 비밀번호는 대소문자, 숫자, 특수문자를 포함해야 합니다.')
], asyncHandler(userController.changePassword));

// @route   DELETE /api/v1/users/account
// @desc    계정 삭제
// @access  Private
router.delete('/account', [
  body('password')
    .notEmpty()
    .withMessage('비밀번호를 입력해주세요.')
], asyncHandler(userController.deleteAccount));

// @route   GET /api/v1/users/dashboard
// @desc    사용자 대시보드 데이터
// @access  Private
router.get('/dashboard', asyncHandler(userController.getDashboard));

// @route   GET /api/v1/users/notifications
// @desc    알림 목록 조회
// @access  Private
router.get('/notifications', asyncHandler(userController.getNotifications));

// @route   PUT /api/v1/users/notifications/:id/read
// @desc    알림 읽음 처리
// @access  Private
router.put('/notifications/:id/read', [
  param('id')
    .isNumeric()
    .withMessage('유효한 알림 ID를 입력해주세요.')
], asyncHandler(userController.markNotificationAsRead));

export default router;
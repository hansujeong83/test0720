import express from 'express';
import { body, param, query } from 'express-validator';
import { asyncHandler } from '../middleware/errorHandler';
import * as childController from '../controllers/childController';

const router = express.Router();

// @route   GET /api/v1/children
// @desc    아이 목록 조회
// @access  Private
router.get('/', asyncHandler(childController.getChildren));

// @route   POST /api/v1/children
// @desc    아이 등록
// @access  Private
router.post('/', [
  body('name')
    .notEmpty()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('이름은 1-50자 사이여야 합니다.'),
  body('birthDate')
    .isISO8601()
    .withMessage('유효한 생년월일을 입력해주세요.'),
  body('gender')
    .optional()
    .isIn(['male', 'female', 'other'])
    .withMessage('성별은 male, female, other 중 하나여야 합니다.'),
  body('diagnosis')
    .optional()
    .isArray()
    .withMessage('진단 정보는 배열 형태여야 합니다.'),
  body('learningStyle')
    .optional()
    .isLength({ max: 50 })
    .withMessage('학습 스타일은 50자 이하여야 합니다.'),
  body('interests')
    .optional()
    .isArray()
    .withMessage('관심사는 배열 형태여야 합니다.')
], asyncHandler(childController.createChild));

// @route   GET /api/v1/children/:id
// @desc    특정 아이 정보 조회
// @access  Private
router.get('/:id', [
  param('id')
    .isNumeric()
    .withMessage('유효한 아이 ID를 입력해주세요.')
], asyncHandler(childController.getChild));

// @route   PUT /api/v1/children/:id
// @desc    아이 정보 수정
// @access  Private
router.put('/:id', [
  param('id')
    .isNumeric()
    .withMessage('유효한 아이 ID를 입력해주세요.'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('이름은 1-50자 사이여야 합니다.'),
  body('birthDate')
    .optional()
    .isISO8601()
    .withMessage('유효한 생년월일을 입력해주세요.'),
  body('gender')
    .optional()
    .isIn(['male', 'female', 'other'])
    .withMessage('성별은 male, female, other 중 하나여야 합니다.'),
  body('diagnosis')
    .optional()
    .isArray()
    .withMessage('진단 정보는 배열 형태여야 합니다.'),
  body('learningStyle')
    .optional()
    .isLength({ max: 50 })
    .withMessage('학습 스타일은 50자 이하여야 합니다.'),
  body('interests')
    .optional()
    .isArray()
    .withMessage('관심사는 배열 형태여야 합니다.')
], asyncHandler(childController.updateChild));

// @route   DELETE /api/v1/children/:id
// @desc    아이 정보 삭제
// @access  Private
router.delete('/:id', [
  param('id')
    .isNumeric()
    .withMessage('유효한 아이 ID를 입력해주세요.')
], asyncHandler(childController.deleteChild));

// @route   GET /api/v1/children/:id/progress
// @desc    아이 성장 기록 조회
// @access  Private
router.get('/:id/progress', [
  param('id')
    .isNumeric()
    .withMessage('유효한 아이 ID를 입력해주세요.'),
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('유효한 시작 날짜를 입력해주세요.'),
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('유효한 종료 날짜를 입력해주세요.'),
  query('metricType')
    .optional()
    .isLength({ max: 50 })
    .withMessage('측정 항목은 50자 이하여야 합니다.')
], asyncHandler(childController.getProgress));

// @route   POST /api/v1/children/:id/progress
// @desc    성장 기록 추가
// @access  Private
router.post('/:id/progress', [
  param('id')
    .isNumeric()
    .withMessage('유효한 아이 ID를 입력해주세요.'),
  body('metricType')
    .notEmpty()
    .isLength({ max: 50 })
    .withMessage('측정 항목을 입력해주세요.'),
  body('metricValue')
    .isNumeric()
    .withMessage('측정값은 숫자여야 합니다.'),
  body('notes')
    .optional()
    .isLength({ max: 500 })
    .withMessage('메모는 500자 이하여야 합니다.')
], asyncHandler(childController.addProgress));

// @route   GET /api/v1/children/:id/sessions
// @desc    코칭 세션 이력 조회
// @access  Private
router.get('/:id/sessions', [
  param('id')
    .isNumeric()
    .withMessage('유효한 아이 ID를 입력해주세요.'),
  query('page')
    .optional()
    .isNumeric()
    .withMessage('페이지 번호는 숫자여야 합니다.'),
  query('limit')
    .optional()
    .isNumeric()
    .withMessage('페이지 크기는 숫자여야 합니다.')
], asyncHandler(childController.getSessions));

export default router;
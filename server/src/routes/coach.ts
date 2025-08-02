import express from 'express';
import { body, param } from 'express-validator';
import { asyncHandler } from '../middleware/errorHandler';
import * as coachController from '../controllers/coachController';

const router = express.Router();

// @route   POST /api/v1/coach/session/start
// @desc    AI 코칭 세션 시작
// @access  Private
router.post('/session/start', [
  body('childId')
    .isNumeric()
    .withMessage('유효한 아이 ID를 입력해주세요.'),
  body('sessionType')
    .isIn(['emotion_coaching', 'learning_support', 'behavior_guidance', 'social_skills'])
    .withMessage('유효한 세션 타입을 선택해주세요.'),
  body('currentEmotion')
    .optional()
    .isLength({ max: 50 })
    .withMessage('감정 상태는 50자 이하여야 합니다.')
], asyncHandler(coachController.startSession));

// @route   POST /api/v1/coach/session/:sessionId/message
// @desc    AI 코치와 대화
// @access  Private
router.post('/session/:sessionId/message', [
  param('sessionId')
    .notEmpty()
    .withMessage('유효한 세션 ID를 입력해주세요.'),
  body('message')
    .notEmpty()
    .isLength({ min: 1, max: 1000 })
    .withMessage('메시지는 1-1000자 사이여야 합니다.'),
  body('messageType')
    .optional()
    .isIn(['text', 'emotion', 'activity', 'assessment'])
    .withMessage('유효한 메시지 타입을 선택해주세요.'),
  body('emotionBefore')
    .optional()
    .isLength({ max: 50 })
    .withMessage('이전 감정은 50자 이하여야 합니다.')
], asyncHandler(coachController.sendMessage));

// @route   POST /api/v1/coach/session/:sessionId/end
// @desc    AI 코칭 세션 종료
// @access  Private
router.post('/session/:sessionId/end', [
  param('sessionId')
    .notEmpty()
    .withMessage('유효한 세션 ID를 입력해주세요.'),
  body('emotionAfter')
    .optional()
    .isLength({ max: 50 })
    .withMessage('이후 감정은 50자 이하여야 합니다.'),
  body('sessionRating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('세션 평점은 1-5 사이의 정수여야 합니다.'),
  body('parentNotes')
    .optional()
    .isLength({ max: 500 })
    .withMessage('부모 메모는 500자 이하여야 합니다.')
], asyncHandler(coachController.endSession));

// @route   GET /api/v1/coach/session/:sessionId
// @desc    세션 상세 정보 조회
// @access  Private
router.get('/session/:sessionId', [
  param('sessionId')
    .notEmpty()
    .withMessage('유효한 세션 ID를 입력해주세요.')
], asyncHandler(coachController.getSession));

// @route   GET /api/v1/coach/session/:sessionId/messages
// @desc    세션 대화 기록 조회
// @access  Private
router.get('/session/:sessionId/messages', [
  param('sessionId')
    .notEmpty()
    .withMessage('유효한 세션 ID를 입력해주세요.')
], asyncHandler(coachController.getSessionMessages));

// @route   GET /api/v1/coach/insights/:childId
// @desc    AI 인사이트 조회
// @access  Private
router.get('/insights/:childId', [
  param('childId')
    .isNumeric()
    .withMessage('유효한 아이 ID를 입력해주세요.')
], asyncHandler(coachController.getInsights));

// @route   POST /api/v1/coach/insights/:childId/generate
// @desc    AI 인사이트 생성
// @access  Private
router.post('/insights/:childId/generate', [
  param('childId')
    .isNumeric()
    .withMessage('유효한 아이 ID를 입력해주세요.'),
  body('insightType')
    .isIn(['emotional_pattern', 'learning_style', 'attention_span', 'social_skills', 'cognitive_development'])
    .withMessage('유효한 인사이트 타입을 선택해주세요.'),
  body('dateRange')
    .optional()
    .isObject()
    .withMessage('날짜 범위는 객체 형태여야 합니다.')
], asyncHandler(coachController.generateInsight));

// @route   POST /api/v1/coach/insights/:insightId/feedback
// @desc    AI 인사이트 피드백 제공
// @access  Private
router.post('/insights/:insightId/feedback', [
  param('insightId')
    .notEmpty()
    .withMessage('유효한 인사이트 ID를 입력해주세요.'),
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('평점은 1-5 사이의 정수여야 합니다.'),
  body('comment')
    .optional()
    .isLength({ max: 500 })
    .withMessage('코멘트는 500자 이하여야 합니다.')
], asyncHandler(coachController.provideFeedback));

// @route   GET /api/v1/coach/recommendations/:childId
// @desc    맞춤형 추천 활동 조회
// @access  Private
router.get('/recommendations/:childId', [
  param('childId')
    .isNumeric()
    .withMessage('유효한 아이 ID를 입력해주세요.')
], asyncHandler(coachController.getRecommendations));

export default router;
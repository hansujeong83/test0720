import express from 'express';
import { param, query } from 'express-validator';
import { asyncHandler } from '../middleware/errorHandler';
import * as analyticsController from '../controllers/analyticsController';

const router = express.Router();

// @route   GET /api/v1/analytics/dashboard
// @desc    실시간 대시보드 데이터
// @access  Private
router.get('/dashboard', asyncHandler(analyticsController.getDashboard));

// @route   GET /api/v1/analytics/child/:childId/overview
// @desc    아이별 종합 분석
// @access  Private
router.get('/child/:childId/overview', [
  param('childId')
    .isNumeric()
    .withMessage('유효한 아이 ID를 입력해주세요.'),
  query('period')
    .optional()
    .isIn(['week', 'month', 'quarter', 'year'])
    .withMessage('기간은 week, month, quarter, year 중 하나여야 합니다.')
], asyncHandler(analyticsController.getChildOverview));

// @route   GET /api/v1/analytics/child/:childId/emotion-trends
// @desc    감정 변화 추이 분석
// @access  Private
router.get('/child/:childId/emotion-trends', [
  param('childId')
    .isNumeric()
    .withMessage('유효한 아이 ID를 입력해주세요.'),
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('유효한 시작 날짜를 입력해주세요.'),
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('유효한 종료 날짜를 입력해주세요.')
], asyncHandler(analyticsController.getEmotionTrends));

// @route   GET /api/v1/analytics/child/:childId/learning-progress
// @desc    학습 진행 상황 분석
// @access  Private
router.get('/child/:childId/learning-progress', [
  param('childId')
    .isNumeric()
    .withMessage('유효한 아이 ID를 입력해주세요.'),
  query('metricTypes')
    .optional()
    .isArray()
    .withMessage('측정 항목은 배열 형태여야 합니다.')
], asyncHandler(analyticsController.getLearningProgress));

// @route   GET /api/v1/analytics/child/:childId/session-analysis
// @desc    세션 활동 분석
// @access  Private
router.get('/child/:childId/session-analysis', [
  param('childId')
    .isNumeric()
    .withMessage('유효한 아이 ID를 입력해주세요.'),
  query('sessionTypes')
    .optional()
    .isArray()
    .withMessage('세션 타입은 배열 형태여야 합니다.')
], asyncHandler(analyticsController.getSessionAnalysis));

// @route   GET /api/v1/analytics/child/:childId/ai-insights-summary
// @desc    AI 인사이트 요약
// @access  Private
router.get('/child/:childId/ai-insights-summary', [
  param('childId')
    .isNumeric()
    .withMessage('유효한 아이 ID를 입력해주세요.')
], asyncHandler(analyticsController.getAIInsightsSummary));

// @route   GET /api/v1/analytics/platform-usage
// @desc    플랫폼 사용 통계
// @access  Private
router.get('/platform-usage', [
  query('granularity')
    .optional()
    .isIn(['hour', 'day', 'week', 'month'])
    .withMessage('단위는 hour, day, week, month 중 하나여야 합니다.')
], asyncHandler(analyticsController.getPlatformUsage));

// @route   GET /api/v1/analytics/export/:childId
// @desc    데이터 내보내기
// @access  Private
router.get('/export/:childId', [
  param('childId')
    .isNumeric()
    .withMessage('유효한 아이 ID를 입력해주세요.'),
  query('format')
    .optional()
    .isIn(['json', 'csv', 'pdf'])
    .withMessage('형식은 json, csv, pdf 중 하나여야 합니다.'),
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('유효한 시작 날짜를 입력해주세요.'),
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('유효한 종료 날짜를 입력해주세요.')
], asyncHandler(analyticsController.exportData));

// @route   GET /api/v1/analytics/realtime/updates
// @desc    실시간 업데이트 스트림
// @access  Private
router.get('/realtime/updates', asyncHandler(analyticsController.getRealtimeUpdates));

export default router;
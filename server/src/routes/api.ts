import express from 'express';
import { query } from 'express-validator';
import { asyncHandler } from '../middleware/errorHandler';
import * as apiController from '../controllers/apiController';

const router = express.Router();

// Government API Integration Routes

// @route   GET /api/v1/rural-development
// @desc    농촌진흥청 API 데이터 조회
// @access  Private
router.get('/rural-development', [
  query('category')
    .optional()
    .isLength({ max: 50 })
    .withMessage('카테고리는 50자 이하여야 합니다.'),
  query('region')
    .optional()
    .isLength({ max: 20 })
    .withMessage('지역은 20자 이하여야 합니다.'),
  query('page')
    .optional()
    .isNumeric()
    .withMessage('페이지 번호는 숫자여야 합니다.'),
  query('limit')
    .optional()
    .isNumeric()
    .withMessage('페이지 크기는 숫자여야 합니다.')
], asyncHandler(apiController.getRuralDevelopmentData));

// @route   GET /api/v1/tourism-data
// @desc    경남관광재단 및 한국관광공사 API 데이터 조회
// @access  Private
router.get('/tourism-data', [
  query('type')
    .optional()
    .isIn(['attractions', 'accommodations', 'restaurants', 'festivals', 'experiences'])
    .withMessage('관광 데이터 타입을 올바르게 선택해주세요.'),
  query('region')
    .optional()
    .isLength({ max: 20 })
    .withMessage('지역은 20자 이하여야 합니다.'),
  query('keyword')
    .optional()
    .isLength({ max: 100 })
    .withMessage('검색어는 100자 이하여야 합니다.')
], asyncHandler(apiController.getTourismData));

// @route   GET /api/v1/agricultural-info
// @desc    경남도 농정국 농업 정보 조회
// @access  Private
router.get('/agricultural-info', [
  query('category')
    .optional()
    .isIn(['crops', 'livestock', 'technology', 'policy', 'support'])
    .withMessage('농업 정보 카테고리를 올바르게 선택해주세요.'),
  query('season')
    .optional()
    .isIn(['spring', 'summer', 'autumn', 'winter'])
    .withMessage('계절을 올바르게 선택해주세요.'),
  query('cropType')
    .optional()
    .isLength({ max: 50 })
    .withMessage('작물 타입은 50자 이하여야 합니다.')
], asyncHandler(apiController.getAgriculturalInfo));

// @route   GET /api/v1/rural-infrastructure
// @desc    한국농어촌공사 인프라 정보 조회
// @access  Private
router.get('/rural-infrastructure', [
  query('type')
    .optional()
    .isIn(['irrigation', 'drainage', 'land_development', 'facilities'])
    .withMessage('인프라 타입을 올바르게 선택해주세요.'),
  query('region')
    .optional()
    .isLength({ max: 20 })
    .withMessage('지역은 20자 이하여야 합니다.'),
  query('status')
    .optional()
    .isIn(['active', 'planned', 'completed'])
    .withMessage('상태를 올바르게 선택해주세요.')
], asyncHandler(apiController.getRuralInfrastructure));

// @route   GET /api/v1/education-resources
// @desc    교육혁신 콘텐츠 및 자료 조회
// @access  Private
router.get('/education-resources', [
  query('subject')
    .optional()
    .isIn(['agriculture', 'tourism', 'sustainability', 'technology', 'language'])
    .withMessage('과목을 올바르게 선택해주세요.'),
  query('level')
    .optional()
    .isIn(['beginner', 'intermediate', 'advanced'])
    .withMessage('레벨을 올바르게 선택해주세요.'),
  query('language')
    .optional()
    .isIn(['ko', 'en', 'zh', 'ja', 'vi'])
    .withMessage('언어를 올바르게 선택해주세요.')
], asyncHandler(apiController.getEducationResources));

// @route   POST /api/v1/sync-government-data
// @desc    정부 API 데이터 동기화 (관리자용)
// @access  Private (Admin only)
router.post('/sync-government-data', [
  query('sources')
    .optional()
    .isArray()
    .withMessage('동기화할 소스는 배열 형태여야 합니다.'),
  query('force')
    .optional()
    .isBoolean()
    .withMessage('강제 동기화 옵션은 boolean 타입이어야 합니다.')
], asyncHandler(apiController.syncGovernmentData));

// @route   GET /api/v1/integrated-search
// @desc    통합 검색 (모든 정부 API 데이터)
// @access  Private
router.get('/integrated-search', [
  query('q')
    .notEmpty()
    .isLength({ min: 1, max: 100 })
    .withMessage('검색어는 1-100자 사이여야 합니다.'),
  query('sources')
    .optional()
    .isArray()
    .withMessage('검색 소스는 배열 형태여야 합니다.'),
  query('page')
    .optional()
    .isNumeric()
    .withMessage('페이지 번호는 숫자여야 합니다.'),
  query('limit')
    .optional()
    .isNumeric()
    .withMessage('페이지 크기는 숫자여야 합니다.')
], asyncHandler(apiController.integratedSearch));

// @route   GET /api/v1/recommendations
// @desc    AI 기반 맞춤 추천
// @access  Private
router.get('/recommendations', [
  query('category')
    .optional()
    .isIn(['tourism', 'agriculture', 'education', 'infrastructure'])
    .withMessage('추천 카테고리를 올바르게 선택해주세요.'),
  query('preferences')
    .optional()
    .isArray()
    .withMessage('선호도는 배열 형태여야 합니다.'),
  query('location')
    .optional()
    .isLength({ max: 50 })
    .withMessage('위치는 50자 이하여야 합니다.')
], asyncHandler(apiController.getRecommendations));

export default router;
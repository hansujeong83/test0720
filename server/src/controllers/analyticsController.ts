import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';

export const getDashboard = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const getChildOverview = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const getEmotionTrends = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const getLearningProgress = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const getSessionAnalysis = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const getAIInsightsSummary = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const getPlatformUsage = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const exportData = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const getRealtimeUpdates = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};
import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';

export const getRuralDevelopmentData = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const getTourismData = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const getAgriculturalInfo = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const getRuralInfrastructure = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const getEducationResources = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const syncGovernmentData = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const integratedSearch = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const getRecommendations = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};
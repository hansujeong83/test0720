import { Response } from 'express';
import { validationResult } from 'express-validator';
import { AuthRequest } from '../middleware/auth';
import { getPool } from '../config/postgres';
import { ChatMessage } from '../models/ChatMessage';
import { AIInsight } from '../models/AIInsight';

export const getChildren = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const pool = getPool();
    const userId = req.user?.id;

    const result = await pool.query(
      `SELECT id, name, birth_date, gender, diagnosis, characteristics, 
              created_at, updated_at
       FROM children 
       WHERE parent_id = $1 AND is_active = true
       ORDER BY created_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      data: {
        children: result.rows.map((child: any) => ({
          id: child.id,
          name: child.name,
          birthDate: child.birth_date,
          gender: child.gender,
          diagnosis: child.diagnosis,
          characteristics: child.characteristics,
          createdAt: child.created_at,
          updatedAt: child.updated_at
        }))
      }
    });
  } catch (error) {
    console.error('Get children error:', error);
    res.status(500).json({
      success: false,
      message: '아이 목록 조회 중 오류가 발생했습니다.',
      code: 'GET_CHILDREN_ERROR'
    });
  }
};

export const createChild = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        success: false,
        message: '입력 데이터를 확인해주세요.',
        errors: errors.array()
      });
      return;
    }

    const { name, birthDate, gender, diagnosis, characteristics } = req.body;
    const pool = getPool();
    const userId = req.user?.id;

    const result = await pool.query(
      `INSERT INTO children (parent_id, name, birth_date, gender, diagnosis, characteristics)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, birth_date, gender, diagnosis, characteristics, created_at`,
      [userId, name, birthDate, gender, diagnosis, characteristics]
    );

    const newChild = result.rows[0];

    res.status(201).json({
      success: true,
      message: '아이 정보가 성공적으로 등록되었습니다.',
      data: {
        child: {
          id: newChild.id,
          name: newChild.name,
          birthDate: newChild.birth_date,
          gender: newChild.gender,
          diagnosis: newChild.diagnosis,
          characteristics: newChild.characteristics,
          createdAt: newChild.created_at
        }
      }
    });
  } catch (error) {
    console.error('Create child error:', error);
    res.status(500).json({
      success: false,
      message: '아이 정보 등록 중 오류가 발생했습니다.',
      code: 'CREATE_CHILD_ERROR'
    });
  }
};

export const getChild = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { childId } = req.params;
    const pool = getPool();
    const userId = req.user?.id;

    const result = await pool.query(
      `SELECT id, name, birth_date, gender, diagnosis, characteristics,
              created_at, updated_at
       FROM children 
       WHERE id = $1 AND parent_id = $2 AND is_active = true`,
      [childId, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: '아이 정보를 찾을 수 없습니다.',
        code: 'CHILD_NOT_FOUND'
      });
      return;
    }

    const child = result.rows[0];

    res.json({
      success: true,
      data: {
        child: {
          id: child.id,
          name: child.name,
          birthDate: child.birth_date,
          gender: child.gender,
          diagnosis: child.diagnosis,
          characteristics: child.characteristics,
          createdAt: child.created_at,
          updatedAt: child.updated_at
        }
      }
    });
  } catch (error) {
    console.error('Get child error:', error);
    res.status(500).json({
      success: false,
      message: '아이 정보 조회 중 오류가 발생했습니다.',
      code: 'GET_CHILD_ERROR'
    });
  }
};

export const updateChild = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        success: false,
        message: '입력 데이터를 확인해주세요.',
        errors: errors.array()
      });
      return;
    }

    const { childId } = req.params;
    const { name, birthDate, gender, diagnosis, characteristics } = req.body;
    const pool = getPool();
    const userId = req.user?.id;

    const result = await pool.query(
      `UPDATE children 
       SET name = $1, birth_date = $2, gender = $3, diagnosis = $4, 
           characteristics = $5, updated_at = CURRENT_TIMESTAMP
       WHERE id = $6 AND parent_id = $7 AND is_active = true
       RETURNING id, name, birth_date, gender, diagnosis, characteristics, updated_at`,
      [name, birthDate, gender, diagnosis, characteristics, childId, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: '아이 정보를 찾을 수 없습니다.',
        code: 'CHILD_NOT_FOUND'
      });
      return;
    }

    const updatedChild = result.rows[0];

    res.json({
      success: true,
      message: '아이 정보가 성공적으로 수정되었습니다.',
      data: {
        child: {
          id: updatedChild.id,
          name: updatedChild.name,
          birthDate: updatedChild.birth_date,
          gender: updatedChild.gender,
          diagnosis: updatedChild.diagnosis,
          characteristics: updatedChild.characteristics,
          updatedAt: updatedChild.updated_at
        }
      }
    });
  } catch (error) {
    console.error('Update child error:', error);
    res.status(500).json({
      success: false,
      message: '아이 정보 수정 중 오류가 발생했습니다.',
      code: 'UPDATE_CHILD_ERROR'
    });
  }
};

export const deleteChild = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { childId } = req.params;
    const pool = getPool();
    const userId = req.user?.id;

    const result = await pool.query(
      `UPDATE children 
       SET is_active = false, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND parent_id = $2 AND is_active = true
       RETURNING id`,
      [childId, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: '아이 정보를 찾을 수 없습니다.',
        code: 'CHILD_NOT_FOUND'
      });
      return;
    }

    res.json({
      success: true,
      message: '아이 정보가 성공적으로 삭제되었습니다.'
    });
  } catch (error) {
    console.error('Delete child error:', error);
    res.status(500).json({
      success: false,
      message: '아이 정보 삭제 중 오류가 발생했습니다.',
      code: 'DELETE_CHILD_ERROR'
    });
  }
};

export const getProgress = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { childId } = req.params;
    const { startDate, endDate, metricType } = req.query;
    const pool = getPool();
    const userId = req.user?.id;

    // 아이가 해당 부모의 소유인지 확인
    const childCheck = await pool.query(
      'SELECT id FROM children WHERE id = $1 AND parent_id = $2 AND is_active = true',
      [childId, userId]
    );

    if (childCheck.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: '아이 정보를 찾을 수 없습니다.',
        code: 'CHILD_NOT_FOUND'
      });
      return;
    }

    let query = `
      SELECT pr.id, pr.metric_type, pr.metric_value, pr.notes, pr.recorded_at,
             cs.session_type, cs.duration_minutes
      FROM progress_records pr
      LEFT JOIN coaching_sessions cs ON pr.session_id = cs.id
      WHERE pr.child_id = $1`;
    
    const params = [childId];
    let paramIndex = 2;

    if (startDate) {
      query += ` AND pr.recorded_at >= $${paramIndex}`;
      params.push(startDate as string);
      paramIndex++;
    }

    if (endDate) {
      query += ` AND pr.recorded_at <= $${paramIndex}`;
      params.push(endDate as string);
      paramIndex++;
    }

    if (metricType) {
      query += ` AND pr.metric_type = $${paramIndex}`;
      params.push(metricType as string);
    }

    query += ' ORDER BY pr.recorded_at DESC';

    const result = await pool.query(query, params);

    res.json({
      success: true,
      data: {
        progress: result.rows.map((record: any) => ({
          id: record.id,
          metricType: record.metric_type,
          metricValue: record.metric_value,
          notes: record.notes,
          recordedAt: record.recorded_at,
          session: record.session_type ? {
            type: record.session_type,
            duration: record.duration_minutes
          } : null
        }))
      }
    });
  } catch (error) {
    console.error('Get progress error:', error);
    res.status(500).json({
      success: false,
      message: '진행 상황 조회 중 오류가 발생했습니다.',
      code: 'GET_PROGRESS_ERROR'
    });
  }
};

export const addProgress = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        success: false,
        message: '입력 데이터를 확인해주세요.',
        errors: errors.array()
      });
      return;
    }

    const { childId } = req.params;
    const { metricType, metricValue, notes, sessionId } = req.body;
    const pool = getPool();
    const userId = req.user?.id;

    // 아이가 해당 부모의 소유인지 확인
    const childCheck = await pool.query(
      'SELECT id FROM children WHERE id = $1 AND parent_id = $2 AND is_active = true',
      [childId, userId]
    );

    if (childCheck.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: '아이 정보를 찾을 수 없습니다.',
        code: 'CHILD_NOT_FOUND'
      });
      return;
    }

    const result = await pool.query(
      `INSERT INTO progress_records (child_id, session_id, metric_type, metric_value, notes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, metric_type, metric_value, notes, recorded_at`,
      [childId, sessionId || null, metricType, metricValue, notes]
    );

    const newProgress = result.rows[0];

    res.status(201).json({
      success: true,
      message: '진행 상황이 성공적으로 기록되었습니다.',
      data: {
        progress: {
          id: newProgress.id,
          metricType: newProgress.metric_type,
          metricValue: newProgress.metric_value,
          notes: newProgress.notes,
          recordedAt: newProgress.recorded_at
        }
      }
    });
  } catch (error) {
    console.error('Add progress error:', error);
    res.status(500).json({
      success: false,
      message: '진행 상황 기록 중 오류가 발생했습니다.',
      code: 'ADD_PROGRESS_ERROR'
    });
  }
};

export const getSessions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { childId } = req.params;
    const { limit = 20, offset = 0, sessionType } = req.query;
    const pool = getPool();
    const userId = req.user?.id;

    // 아이가 해당 부모의 소유인지 확인
    const childCheck = await pool.query(
      'SELECT id FROM children WHERE id = $1 AND parent_id = $2 AND is_active = true',
      [childId, userId]
    );

    if (childCheck.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: '아이 정보를 찾을 수 없습니다.',
        code: 'CHILD_NOT_FOUND'
      });
      return;
    }

    let query = `
      SELECT id, session_type, status, duration_minutes, notes, 
             started_at, ended_at, created_at
      FROM coaching_sessions 
      WHERE child_id = $1`;
    
    const params = [childId];
    let paramIndex = 2;

    if (sessionType) {
      query += ` AND session_type = $${paramIndex}`;
      params.push(sessionType as string);
      paramIndex++;
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(Number(limit).toString(), Number(offset).toString());

    const result = await pool.query(query, params);

    res.json({
      success: true,
      data: {
        sessions: result.rows.map((session: any) => ({
          id: session.id,
          sessionType: session.session_type,
          status: session.status,
          duration: session.duration_minutes,
          notes: session.notes,
          startedAt: session.started_at,
          endedAt: session.ended_at,
          createdAt: session.created_at
        })),
        pagination: {
          limit: Number(limit),
          offset: Number(offset),
          total: result.rows.length
        }
      }
    });
  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({
      success: false,
      message: '세션 목록 조회 중 오류가 발생했습니다.',
      code: 'GET_SESSIONS_ERROR'
    });
  }
};
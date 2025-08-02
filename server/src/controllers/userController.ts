import { Response } from 'express';
import { validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import { AuthRequest } from '../middleware/auth';
import { getPool } from '../config/postgres';
import { deleteSession } from '../config/redis';
export const getProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const pool = getPool();
    const userId = req.user?.id;

    const result = await pool.query(
      `SELECT id, email, name, phone, role, is_verified, 
              created_at, updated_at, last_login_at
       FROM users 
       WHERE id = $1 AND is_active = true`,
      [userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: '사용자 정보를 찾을 수 없습니다.',
        code: 'USER_NOT_FOUND'
      });
      return;
    }

    const user = result.rows[0];

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          role: user.role,
          isVerified: user.is_verified,
          createdAt: user.created_at,
          updatedAt: user.updated_at,
          lastLoginAt: user.last_login_at
        }
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: '프로필 조회 중 오류가 발생했습니다.',
      code: 'GET_PROFILE_ERROR'
    });
  }
};

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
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

    const { name, phone } = req.body;
    const pool = getPool();
    const userId = req.user?.id;

    const result = await pool.query(
      `UPDATE users 
       SET name = $1, phone = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3 AND is_active = true
       RETURNING id, email, name, phone, role, updated_at`,
      [name, phone, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: '사용자 정보를 찾을 수 없습니다.',
        code: 'USER_NOT_FOUND'
      });
      return;
    }

    const updatedUser = result.rows[0];

    res.json({
      success: true,
      message: '프로필이 성공적으로 업데이트되었습니다.',
      data: {
        user: {
          id: updatedUser.id,
          email: updatedUser.email,
          name: updatedUser.name,
          phone: updatedUser.phone,
          role: updatedUser.role,
          updatedAt: updatedUser.updated_at
        }
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: '프로필 업데이트 중 오류가 발생했습니다.',
      code: 'UPDATE_PROFILE_ERROR'
    });
  }
};

export const changePassword = async (req: AuthRequest, res: Response): Promise<void> => {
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

    const { currentPassword, newPassword } = req.body;
    const pool = getPool();
    const userId = req.user?.id;

    // 현재 비밀번호 확인
    const userResult = await pool.query(
      'SELECT password_hash FROM users WHERE id = $1 AND is_active = true',
      [userId]
    );

    if (userResult.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: '사용자 정보를 찾을 수 없습니다.',
        code: 'USER_NOT_FOUND'
      });
      return;
    }

    const user = userResult.rows[0];
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password_hash);

    if (!isCurrentPasswordValid) {
      res.status(400).json({
        success: false,
        message: '현재 비밀번호가 일치하지 않습니다.',
        code: 'INVALID_CURRENT_PASSWORD'
      });
      return;
    }

    // 새 비밀번호 해싱
    const saltRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

    // 비밀번호 업데이트
    await pool.query(
      `UPDATE users 
       SET password_hash = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [newPasswordHash, userId]
    );

    res.json({
      success: true,
      message: '비밀번호가 성공적으로 변경되었습니다.'
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: '비밀번호 변경 중 오류가 발생했습니다.',
      code: 'CHANGE_PASSWORD_ERROR'
    });
  }
};

export const deleteAccount = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { password } = req.body;
    const pool = getPool();
    const userId = req.user?.id;
    const sessionId = req.user?.sessionId;

    // 비밀번호 확인
    const userResult = await pool.query(
      'SELECT password_hash FROM users WHERE id = $1 AND is_active = true',
      [userId]
    );

    if (userResult.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: '사용자 정보를 찾을 수 없습니다.',
        code: 'USER_NOT_FOUND'
      });
      return;
    }

    const user = userResult.rows[0];
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      res.status(400).json({
        success: false,
        message: '비밀번호가 일치하지 않습니다.',
        code: 'INVALID_PASSWORD'
      });
      return;
    }

    // 계정 비활성화 (완전 삭제가 아닌 soft delete)
    await pool.query(
      `UPDATE users 
       SET is_active = false, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [userId]
    );

    // 자녀 정보도 비활성화
    await pool.query(
      `UPDATE children 
       SET is_active = false, updated_at = CURRENT_TIMESTAMP
       WHERE parent_id = $1`,
      [userId]
    );

    // 세션 삭제
    if (sessionId) {
      await deleteSession(sessionId);
    }

    res.json({
      success: true,
      message: '계정이 성공적으로 삭제되었습니다.'
    });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({
      success: false,
      message: '계정 삭제 중 오류가 발생했습니다.',
      code: 'DELETE_ACCOUNT_ERROR'
    });
  }
};

export const getDashboard = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const pool = getPool();
    const userId = req.user?.id;

    // 자녀 정보 조회
    const childrenResult = await pool.query(
      `SELECT id, name, diagnosis FROM children 
       WHERE parent_id = $1 AND is_active = true`,
      [userId]
    );

    // 최근 세션 정보
    const recentSessionsResult = await pool.query(
      `SELECT cs.id, cs.session_type, cs.status, cs.started_at, cs.ended_at,
              c.name as child_name
       FROM coaching_sessions cs
       JOIN children c ON cs.child_id = c.id
       WHERE c.parent_id = $1
       ORDER BY cs.started_at DESC
       LIMIT 5`,
      [userId]
    );

    // 진행 상황 통계
    const progressStatsResult = await pool.query(
      `SELECT 
         COUNT(DISTINCT cs.id) as total_sessions,
         COUNT(CASE WHEN cs.status = 'completed' THEN 1 END) as completed_sessions,
         AVG(cs.duration_minutes) as avg_session_duration,
         COUNT(DISTINCT pr.id) as total_progress_records
       FROM coaching_sessions cs
       LEFT JOIN progress_records pr ON cs.id = pr.session_id
       JOIN children c ON cs.child_id = c.id
       WHERE c.parent_id = $1`,
      [userId]
    );

    const stats = progressStatsResult.rows[0];

    res.json({
      success: true,
      data: {
        children: childrenResult.rows.map((child: any) => ({
          id: child.id,
          name: child.name,
          diagnosis: child.diagnosis
        })),
        recentSessions: recentSessionsResult.rows.map((session: any) => ({
          id: session.id,
          sessionType: session.session_type,
          status: session.status,
          startedAt: session.started_at,
          endedAt: session.ended_at,
          childName: session.child_name
        })),
        statistics: {
          totalSessions: parseInt(stats.total_sessions) || 0,
          completedSessions: parseInt(stats.completed_sessions) || 0,
          averageSessionDuration: parseFloat(stats.avg_session_duration) || 0,
          totalProgressRecords: parseInt(stats.total_progress_records) || 0
        }
      }
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({
      success: false,
      message: '대시보드 조회 중 오류가 발생했습니다.',
      code: 'GET_DASHBOARD_ERROR'
    });
  }
};

export const getNotifications = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { limit = 20, offset = 0, unreadOnly = false } = req.query;
    const pool = getPool();
    const userId = req.user?.id;

    let query = `
      SELECT id, title, message, type, is_read, created_at, metadata
      FROM notifications 
      WHERE user_id = $1`;
    
    const params = [userId];
    let paramIndex = 2;

    if (unreadOnly === 'true') {
      query += ` AND is_read = false`;
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(Number(limit), Number(offset));

    const result = await pool.query(query, params);

    // 읽지 않은 알림 수 조회
    const unreadCountResult = await pool.query(
      'SELECT COUNT(*) as unread_count FROM notifications WHERE user_id = $1 AND is_read = false',
      [userId]
    );

    res.json({
      success: true,
      data: {
        notifications: result.rows.map((notification: any) => ({
          id: notification.id,
          title: notification.title,
          message: notification.message,
          type: notification.type,
          isRead: notification.is_read,
          createdAt: notification.created_at,
          metadata: notification.metadata
        })),
        unreadCount: parseInt(unreadCountResult.rows[0].unread_count),
        pagination: {
          limit: Number(limit),
          offset: Number(offset)
        }
      }
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: '알림 목록 조회 중 오류가 발생했습니다.',
      code: 'GET_NOTIFICATIONS_ERROR'
    });
  }
};

export const markNotificationAsRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { notificationId } = req.params;
    const pool = getPool();
    const userId = req.user?.id;

    const result = await pool.query(
      `UPDATE notifications 
       SET is_read = true, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2
       RETURNING id, is_read`,
      [notificationId, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: '알림을 찾을 수 없습니다.',
        code: 'NOTIFICATION_NOT_FOUND'
      });
      return;
    }

    res.json({
      success: true,
      message: '알림이 읽음으로 표시되었습니다.',
      data: {
        notification: {
          id: result.rows[0].id,
          isRead: result.rows[0].is_read
        }
      }
    });
  } catch (error) {
    console.error('Mark notification as read error:', error);
    res.status(500).json({
      success: false,
      message: '알림 상태 업데이트 중 오류가 발생했습니다.',
      code: 'MARK_NOTIFICATION_ERROR'
    });
  }
};
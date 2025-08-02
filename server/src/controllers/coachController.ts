import { Response } from 'express';
import { validationResult } from 'express-validator';
import { AuthRequest } from '../middleware/auth';
import { getPool } from '../config/postgres';
import { ChatMessage } from '../models/ChatMessage';
import { AIInsight } from '../models/AIInsight';

// AI 코칭 세션 시작
export const startSession = async (req: AuthRequest, res: Response): Promise<void> => {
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

    const { childId, sessionType, currentEmotion } = req.body;
    const pool = getPool();
    const userId = req.user?.id;

    // 아이가 해당 부모의 소유인지 확인
    const childCheck = await pool.query(
      'SELECT id, name, diagnosis FROM children WHERE id = $1 AND parent_id = $2 AND is_active = true',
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

    const child = childCheck.rows[0];

    // 새 코칭 세션 생성
    const sessionResult = await pool.query(
      `INSERT INTO coaching_sessions (child_id, session_type, status, started_at)
       VALUES ($1, $2, 'active', CURRENT_TIMESTAMP)
       RETURNING id, session_type, status, started_at`,
      [childId, sessionType]
    );

    const session = sessionResult.rows[0];

    // 초기 AI 환영 메시지 생성
    const welcomeMessage = generateWelcomeMessage(child.name, sessionType, child.diagnosis);
    
    // MongoDB에 대화 메시지 저장
    const chatMessage = new ChatMessage({
      sessionId: session.id,
      childId: childId,
      sender: 'ai',
      message: welcomeMessage,
      messageType: 'greeting',
      timestamp: new Date(),
      metadata: {
        sessionType,
        currentEmotion,
        childInfo: {
          name: child.name,
          diagnosis: child.diagnosis
        }
      }
    });

    await chatMessage.save();

    res.status(201).json({
      success: true,
      message: 'AI 코칭 세션이 시작되었습니다.',
      data: {
        session: {
          id: session.id,
          sessionType: session.session_type,
          status: session.status,
          startedAt: session.started_at
        },
        welcomeMessage: welcomeMessage,
        child: {
          id: child.id,
          name: child.name
        }
      }
    });
  } catch (error) {
    console.error('Start session error:', error);
    res.status(500).json({
      success: false,
      message: 'AI 코칭 세션 시작 중 오류가 발생했습니다.',
      code: 'START_SESSION_ERROR'
    });
  }
};

// AI 코치와 대화
export const sendMessage = async (req: AuthRequest, res: Response): Promise<void> => {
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

    const { sessionId } = req.params;
    const { message, messageType = 'text', emotionBefore } = req.body;
    const pool = getPool();
    const userId = req.user?.id;

    // 세션 유효성 확인
    const sessionCheck = await pool.query(
      `SELECT cs.id, cs.child_id, cs.session_type, cs.status, c.name, c.diagnosis
       FROM coaching_sessions cs
       JOIN children c ON cs.child_id = c.id
       WHERE cs.id = $1 AND c.parent_id = $2 AND cs.status = 'active'`,
      [sessionId, userId]
    );

    if (sessionCheck.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: '활성 세션을 찾을 수 없습니다.',
        code: 'SESSION_NOT_FOUND'
      });
      return;
    }

    const session = sessionCheck.rows[0];

    // 사용자 메시지 저장
    const userMessage = new ChatMessage({
      sessionId: sessionId,
      childId: session.child_id,
      sender: 'user',
      message: message,
      messageType: messageType,
      timestamp: new Date(),
      metadata: {
        emotionBefore,
        sessionType: session.session_type
      }
    });

    await userMessage.save();

    // AI 응답 생성 (실제 구현에서는 OpenAI API 호출)
    const aiResponse = await generateAIResponse(message, session, messageType);

    // AI 응답 저장
    const aiMessage = new ChatMessage({
      sessionId: sessionId,
      childId: session.child_id,
      sender: 'ai',
      message: aiResponse,
      messageType: 'response',
      timestamp: new Date(),
      metadata: {
        respondingTo: userMessage._id,
        sessionType: session.session_type,
        childInfo: {
          name: session.name,
          diagnosis: session.diagnosis
        }
      }
    });

    await aiMessage.save();

    res.json({
      success: true,
      data: {
        userMessage: {
          id: userMessage._id,
          message: userMessage.message,
          timestamp: userMessage.timestamp
        },
        aiResponse: {
          id: aiMessage._id,
          message: aiMessage.message,
          timestamp: aiMessage.timestamp
        }
      }
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: '메시지 전송 중 오류가 발생했습니다.',
      code: 'SEND_MESSAGE_ERROR'
    });
  }
};

// AI 코칭 세션 종료
export const endSession = async (req: AuthRequest, res: Response): Promise<void> => {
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

    const { sessionId } = req.params;
    const { emotionAfter, sessionRating, parentNotes } = req.body;
    const pool = getPool();
    const userId = req.user?.id;

    // 세션 유효성 확인
    const sessionCheck = await pool.query(
      `SELECT cs.id, cs.child_id, cs.started_at, c.parent_id
       FROM coaching_sessions cs
       JOIN children c ON cs.child_id = c.id
       WHERE cs.id = $1 AND c.parent_id = $2 AND cs.status = 'active'`,
      [sessionId, userId]
    );

    if (sessionCheck.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: '활성 세션을 찾을 수 없습니다.',
        code: 'SESSION_NOT_FOUND'
      });
      return;
    }

    const session = sessionCheck.rows[0];

    // 세션 종료 시간 계산
    const startTime = new Date(session.started_at);
    const endTime = new Date();
    const durationMinutes = Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60));

    // 세션 업데이트
    const updateResult = await pool.query(
      `UPDATE coaching_sessions 
       SET status = 'completed', ended_at = CURRENT_TIMESTAMP, 
           duration_minutes = $1, notes = $2
       WHERE id = $3
       RETURNING id, status, ended_at, duration_minutes`,
      [durationMinutes, parentNotes, sessionId]
    );

    const updatedSession = updateResult.rows[0];

    // 세션 요약 AI 인사이트 생성
    const sessionSummary = await generateSessionSummary(sessionId, session.child_id);

    // 진행 상황 기록 추가
    if (sessionRating) {
      await pool.query(
        `INSERT INTO progress_records (child_id, session_id, metric_type, metric_value, notes)
         VALUES ($1, $2, 'session_rating', $3, $4)`,
        [session.child_id, sessionId, sessionRating, '세션 만족도 평가']
      );
    }

    if (emotionAfter) {
      await pool.query(
        `INSERT INTO progress_records (child_id, session_id, metric_type, metric_value, notes)
         VALUES ($1, $2, 'emotion_after', $3, $4)`,
        [session.child_id, sessionId, emotionAfter, '세션 후 감정 상태']
      );
    }

    res.json({
      success: true,
      message: 'AI 코칭 세션이 종료되었습니다.',
      data: {
        session: {
          id: updatedSession.id,
          status: updatedSession.status,
          endedAt: updatedSession.ended_at,
          duration: updatedSession.duration_minutes
        },
        summary: sessionSummary
      }
    });
  } catch (error) {
    console.error('End session error:', error);
    res.status(500).json({
      success: false,
      message: '세션 종료 중 오류가 발생했습니다.',
      code: 'END_SESSION_ERROR'
    });
  }
};

// 세션 상세 정보 조회
export const getSession = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    const pool = getPool();
    const userId = req.user?.id;

    const result = await pool.query(
      `SELECT cs.id, cs.session_type, cs.status, cs.duration_minutes, cs.notes,
              cs.started_at, cs.ended_at, cs.created_at,
              c.id as child_id, c.name as child_name
       FROM coaching_sessions cs
       JOIN children c ON cs.child_id = c.id
       WHERE cs.id = $1 AND c.parent_id = $2`,
      [sessionId, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: '세션을 찾을 수 없습니다.',
        code: 'SESSION_NOT_FOUND'
      });
      return;
    }

    const session = result.rows[0];

    res.json({
      success: true,
      data: {
        session: {
          id: session.id,
          sessionType: session.session_type,
          status: session.status,
          duration: session.duration_minutes,
          notes: session.notes,
          startedAt: session.started_at,
          endedAt: session.ended_at,
          createdAt: session.created_at,
          child: {
            id: session.child_id,
            name: session.child_name
          }
        }
      }
    });
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({
      success: false,
      message: '세션 조회 중 오류가 발생했습니다.',
      code: 'GET_SESSION_ERROR'
    });
  }
};

// 세션 대화 기록 조회
export const getSessionMessages = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    const pool = getPool();
    const userId = req.user?.id;

    // 세션 권한 확인
    const sessionCheck = await pool.query(
      `SELECT cs.id FROM coaching_sessions cs
       JOIN children c ON cs.child_id = c.id
       WHERE cs.id = $1 AND c.parent_id = $2`,
      [sessionId, userId]
    );

    if (sessionCheck.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: '세션을 찾을 수 없습니다.',
        code: 'SESSION_NOT_FOUND'
      });
      return;
    }

    // MongoDB에서 채팅 메시지 조회
    const messages = await ChatMessage.find({ sessionId })
      .sort({ timestamp: 1 })
      .select('sender message messageType timestamp metadata');

    res.json({
      success: true,
      data: {
        messages: messages.map(msg => ({
          id: msg._id,
          sender: msg.sender,
          message: msg.message,
          messageType: msg.messageType,
          timestamp: msg.timestamp,
          metadata: msg.metadata
        }))
      }
    });
  } catch (error) {
    console.error('Get session messages error:', error);
    res.status(500).json({
      success: false,
      message: '대화 기록 조회 중 오류가 발생했습니다.',
      code: 'GET_MESSAGES_ERROR'
    });
  }
};

// AI 인사이트 조회
export const getInsights = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { childId } = req.params;
    const pool = getPool();
    const userId = req.user?.id;

    // 아이 권한 확인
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

    // MongoDB에서 AI 인사이트 조회
    const insights = await AIInsight.find({ childId })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('insightType title content confidence tags metrics createdAt');

    res.json({
      success: true,
      data: {
        insights: insights.map(insight => ({
          id: insight._id,
          insightType: insight.insightType,
          title: insight.title,
          content: insight.content,
          confidence: insight.confidence,
          tags: insight.tags,
          metrics: insight.metrics,
          createdAt: insight.createdAt
        }))
      }
    });
  } catch (error) {
    console.error('Get insights error:', error);
    res.status(500).json({
      success: false,
      message: 'AI 인사이트 조회 중 오류가 발생했습니다.',
      code: 'GET_INSIGHTS_ERROR'
    });
  }
};

// 나머지 컨트롤러 함수들 - 실제 구현에서 완성
export const generateInsight = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(501).json({
    success: false,
    message: '아직 구현되지 않은 기능입니다.',
    code: 'NOT_IMPLEMENTED'
  });
};

export const provideFeedback = async (req: AuthRequest, res: Response): Promise<void> => {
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

// 유틸리티 함수들
function generateWelcomeMessage(childName: string, sessionType: string, diagnosis: string[]): string {
  const sessionMessages = {
    emotion_coaching: `안녕 ${childName}! 오늘 기분이 어때? 감정에 대해 이야기해보자 😊`,
    learning_support: `${childName}, 함께 재미있게 공부해보자! 궁금한 게 있으면 언제든 물어봐 📚`,
    behavior_guidance: `${childName}, 오늘도 좋은 하루 만들어보자! 어떤 일이 있었는지 들려줄래? 🌟`,
    social_skills: `${childName}, 친구들과 어떻게 지내고 있어? 사회적 기술을 함께 연습해보자! 👫`
  };

  return sessionMessages[sessionType as keyof typeof sessionMessages] || 
         `안녕 ${childName}! 오늘 함께 이야기해보자 😊`;
}

async function generateAIResponse(userMessage: string, session: any, messageType: string): Promise<string> {
  // 실제 구현에서는 OpenAI API를 사용하여 맞춤형 응답 생성
  // 현재는 간단한 응답 생성
  
  const responses = {
    emotion_coaching: [
      "네 감정을 이해해. 그런 기분이 들 때는 어떻게 하면 좋을까?",
      "감정을 표현하는 것은 중요해. 더 자세히 이야기해줄래?",
      "그런 느낌이구나. 함께 이 감정을 잘 다뤄보자."
    ],
    learning_support: [
      "좋은 질문이야! 함께 차근차근 알아보자.",
      "그건 정말 흥미로운 주제네! 어떤 부분이 궁금해?",
      "잘하고 있어! 계속 이런 호기심을 가져봐."
    ],
    behavior_guidance: [
      "그런 상황에서는 어떻게 행동하는 게 좋을까 생각해보자.",
      "네가 한 선택에 대해 어떻게 생각해?",
      "다음에는 어떻게 하면 더 좋을까 함께 생각해보자."
    ],
    social_skills: [
      "친구들과의 관계는 어때? 어려운 점이 있으면 이야기해줘.",
      "다른 사람의 기분을 이해하는 것도 중요해. 어떻게 생각해?",
      "사회적 상황에서 이런 방법도 있어. 시도해볼래?"
    ]
  };

  const sessionResponses = responses[session.session_type as keyof typeof responses] || 
                          ["정말 흥미로운 이야기네! 더 자세히 들려줄래?"];
  
  return sessionResponses[Math.floor(Math.random() * sessionResponses.length)];
}

async function generateSessionSummary(sessionId: string, childId: number): Promise<string> {
  // 실제 구현에서는 세션 내용을 분석하여 AI 기반 요약 생성
  return "오늘 세션에서는 감정 표현과 자기 조절 능력이 향상되었습니다. 계속해서 긍정적인 발전을 보이고 있어요!";
}
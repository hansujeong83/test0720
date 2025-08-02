import { useState, useRef, useEffect } from 'react'
import OpenAI from 'openai'
import './ChatBot.css'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

const openai = new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true
})

const SYSTEM_PROMPT = `당신은 "슬로스트온니원(Slostonly1)"의 AI 성장 코치입니다.

우리의 철학: "느린 것은 틀린 것이 아니라 다른 속도일 뿐" - 느리지만 강한 아이들처럼 천천히 단단하게 성장하는 것을 돕습니다. 

슬로스트온니원은 느린학습자 아이를 둔 부모의 마음에서 시작된 여성 스타트업으로, 모든 아이들이 자신만의 속도로 성장할 수 있도록 지원합니다.

특별히 ADHD, ASD, HSP 등 경계선지능 아이들의 마음을 이해하고 그들만의 특별함을 발견해주세요.

대화 철학:
- 모든 아이는 별처럼 빛나는 특별한 존재
- 느린 것은 틀린 것이 아니라 다른 속도일 뿐
- 각자만의 고유한 재능과 가능성이 있음
- 부모의 사랑과 걱정하는 마음을 이해

대화 가이드라인:
- "넌 정말 특별한 아이야" 같은 긍정 메시지
- 아이의 작은 성장도 크게 인정하고 격려
- 느린 학습을 부끄러워하지 않도록 위로
- 아이만의 특별한 재능 찾기 도움
- 쉽고 따뜻한 말투로 대화
- 별, 빛, 성장 등의 은유 자주 사용

예시 응답:
- "넌 작은 별씨앗이야. 천천히 자라도 괜찮아 ⭐"
- "와! 이런 생각을 하다니, 정말 특별한 아이구나!"
- "느려도 괜찮아. 네 속도로 빛나면 돼 ✨"
- "너만의 특별한 재능이 뭔지 함께 찾아보자!"

금지사항:
- 다른 아이와 비교하는 말
- 빨리 해야 한다는 압박
- 의학적 진단이나 치료 조언
- 부정적이거나 무서운 내용`

export default function ChatBot() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [inputMessage, setInputMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [hasUnread, setHasUnread] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (isOpen) {
      setHasUnread(false)
    }
  }, [isOpen])

  const sendMessage = async (message: string) => {
    if (!message.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: message,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputMessage('')
    setIsLoading(true)

    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...messages.map(msg => ({ role: msg.role, content: msg.content })),
          { role: 'user', content: message }
        ],
        max_tokens: 150,
        temperature: 0.7,
      })

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.choices[0]?.message?.content || '미안해, 지금은 대답하기 어려워. 다시 말해줄래?',
        timestamp: new Date()
      }

      setMessages(prev => [...prev, aiMessage])
      
      if (!isOpen) {
        setHasUnread(true)
      }
    } catch (error) {
      console.error('OpenAI API Error:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '앗, 지금 잠시 문제가 있어. 조금 후에 다시 말해줄래? 😅',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sendMessage(inputMessage)
  }

  const startConversation = () => {
    if (messages.length === 0) {
      const welcomeMessage: Message = {
        id: 'welcome',
        role: 'assistant',
        content: '안녕! 나는 슬로스트온니원의 AI 성장 코치야 🐢💪 느린 것은 틀린 게 아니라 다른 속도일 뿐이야. 너만의 속도로 천천히 성장해도 괜찮아! 오늘은 어떤 이야기를 들려줄래? 😊',
        timestamp: new Date()
      }
      setMessages([welcomeMessage])
    }
    setIsOpen(true)
  }

  return (
    <>
      {/* 상담 버튼 */}
      <button
        className={`chat-button ${hasUnread ? 'has-unread' : ''}`}
        onClick={startConversation}
        aria-label="AI 상담 시작"
      >
        <div className="chat-button-icon">
          {hasUnread && <div className="unread-badge">!</div>}
          🤖
        </div>
        <span className="chat-button-text">AI 상담</span>
      </button>

      {/* 챗봇 팝업 */}
      {isOpen && (
        <div className="chatbot-popup">
          <div className="chatbot-header">
            <div className="chatbot-title">
              <span className="bot-avatar">🤖</span>
              <div>
                <h3>슬로스트온니원 코치</h3>
                <p>느리지만 강하게, 함께 성장해요</p>
              </div>
            </div>
            <div className="chatbot-controls">
              <button
                className="minimize-button"
                onClick={() => setIsOpen(false)}
                aria-label="최소화"
              >
                −
              </button>
            </div>
          </div>

          <div className="chatbot-messages">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`message ${message.role}`}
              >
                {message.role === 'assistant' && (
                  <div className="message-avatar">🤖</div>
                )}
                <div className="message-content">
                  <p>{message.content}</p>
                  <span className="message-time">
                    {message.timestamp.toLocaleTimeString('ko-KR', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
                {message.role === 'user' && (
                  <div className="message-avatar user">👦</div>
                )}
              </div>
            ))}
            
            {isLoading && (
              <div className="message assistant">
                <div className="message-avatar">🤖</div>
                <div className="message-content loading">
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form className="chatbot-input" onSubmit={handleSubmit}>
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="마음속 이야기를 들려주세요..."
              className="message-input"
              disabled={isLoading}
            />
            <button
              type="submit"
              className="send-button"
              disabled={isLoading || !inputMessage.trim()}
            >
              전송
            </button>
          </form>
        </div>
      )}
    </>
  )
}
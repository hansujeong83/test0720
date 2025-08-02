import { useState } from 'react'
import './App.css'
import ChatBot from './ChatBot'

function App() {
  const [activeSection, setActiveSection] = useState('home')

  return (
    <div className="app">
      <Header activeSection={activeSection} setActiveSection={setActiveSection} />
      
      {activeSection === 'home' && <HomePage />}
      {activeSection === 'platform' && <PlatformPage />}
      {activeSection === 'about' && <AboutPage />}
      {activeSection === 'contact' && <ContactPage />}
      
      <ChatBot />
    </div>
  )
}

function Header({ activeSection, setActiveSection }: { 
  activeSection: string; 
  setActiveSection: (section: string) => void; 
}) {
  return (
    <header className="header">
      <div className="container">
        <div className="logo">
          <span className="logo-text">슬로스트온니원</span>
          <span className="logo-tagline">Slostonly1</span>
        </div>
        
        <nav className="nav">
          <button 
            className={`nav-item ${activeSection === 'home' ? 'active' : ''}`}
            onClick={() => setActiveSection('home')}
          >
            홈
          </button>
          <button 
            className={`nav-item ${activeSection === 'platform' ? 'active' : ''}`}
            onClick={() => setActiveSection('platform')}
          >
            플랫폼
          </button>
          <button 
            className={`nav-item ${activeSection === 'about' ? 'active' : ''}`}
            onClick={() => setActiveSection('about')}
          >
            소개
          </button>
          <button 
            className={`nav-item ${activeSection === 'contact' ? 'active' : ''}`}
            onClick={() => setActiveSection('contact')}
          >
            문의
          </button>
        </nav>
        
        <div className="header-actions">
          <button className="btn-secondary">로그인</button>
          <button className="btn-primary">시작하기</button>
        </div>
      </div>
    </header>
  )
}

function HomePage() {
  return (
    <main className="home-page">
      <HeroSection />
      <FeaturesSection />
      <StatsSection />
      <TestimonialsSection />
    </main>
  )
}

function HeroSection() {
  return (
    <section className="hero">
      <div className="container">
        <div className="hero-content">
          <div className="hero-text">
            <h1 className="hero-title">
              느리지만 강한 우리,<br />
              <span className="gradient-text">함께 성장하는</span><br />
              포용적 성장 플랫폼
            </h1>
            <p className="hero-description">
              ADHD, ASD, HSP 아이들과 같이 느린 속도로 성장하지만, 
              더 단단하고 특별한 가치를 만들어가는 통합 플랫폼입니다.
            </p>
            <div className="hero-actions">
              <button className="btn-primary-large">플랫폼 시작하기</button>
              <button className="btn-outline">더 알아보기</button>
            </div>
            <div className="hero-stats">
              <div className="stat">
                <span className="stat-number">1000+</span>
                <span className="stat-label">지원받은 아이들</span>
              </div>
              <div className="stat">
                <span className="stat-number">5개</span>
                <span className="stat-label">정부기관 API 연동</span>
              </div>
              <div className="stat">
                <span className="stat-number">50+</span>
                <span className="stat-label">협력 기관</span>
              </div>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-card">
              <div className="card-icon">🌱</div>
              <h3>성장 지원</h3>
              <p>아이들의 속도에 맞춘 맞춤형 성장 프로그램</p>
            </div>
            <div className="hero-card">
              <div className="card-icon">🤝</div>
              <h3>함께하는 성장</h3>
              <p>지역사회와 함께하는 협력적 성장</p>
            </div>
            <div className="hero-card">
              <div className="card-icon">🌍</div>
              <h3>글로벌 임팩트</h3>
              <p>농업-관광-교육을 연결하는 국제협력</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function FeaturesSection() {
  const features = [
    {
      icon: '🧠',
      title: 'AI 기반 감성지능 코칭',
      description: 'ADHD, ASD, HSP 아이들을 위한 개인 맞춤형 AI 코치가 감정 발달을 도와줍니다.',
      color: 'blue'
    },
    {
      icon: '🌾',
      title: '농업-관광 통합 플랫폼',
      description: '정부기관 API 연동으로 지속가능한 농촌 발전과 국제협력을 실현합니다.',
      color: 'green'
    },
    {
      icon: '🎓',
      title: '교육혁신 콘텐츠',
      description: '다국어 교육 플랫폼으로 글로벌 농업기술과 관광 지식을 전파합니다.',
      color: 'orange'
    }
  ]

  return (
    <section className="features">
      <div className="container">
        <div className="section-header">
          <h2 className="section-title">플랫폼 핵심 기능</h2>
          <p className="section-description">
            세 개의 통합된 플랫폼으로 포용적 성장을 실현합니다
          </p>
        </div>
        <div className="features-grid">
          {features.map((feature, index) => (
            <div key={index} className={`feature-card ${feature.color}`}>
              <div className="feature-icon">{feature.icon}</div>
              <h3 className="feature-title">{feature.title}</h3>
              <p className="feature-description">{feature.description}</p>
              <button className="feature-link">자세히 보기 →</button>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function StatsSection() {
  return (
    <section className="stats-section">
      <div className="container">
        <div className="stats-content">
          <h2>숫자로 보는 성과</h2>
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-value">98%</span>
              <span className="stat-desc">사용자 만족도</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">5개</span>
              <span className="stat-desc">정부기관 API 연동</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">15개국</span>
              <span className="stat-desc">글로벌 네트워크</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">24/7</span>
              <span className="stat-desc">AI 코치 서비스</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function TestimonialsSection() {
  return (
    <section className="testimonials">
      <div className="container">
        <h2 className="section-title">사용자 후기</h2>
        <div className="testimonials-grid">
          <div className="testimonial-card">
            <div className="testimonial-content">
              "ADHD 아이를 키우면서 많은 어려움이 있었는데, 슬로스트온니원 덕분에 아이의 속도에 맞춘 성장을 도울 수 있게 되었어요."
            </div>
            <div className="testimonial-author">
              <strong>김○○ 님</strong>
              <span>초등학교 3학년 학부모</span>
            </div>
          </div>
          <div className="testimonial-card">
            <div className="testimonial-content">
              "농업과 교육을 연결하는 혁신적인 접근이 인상적이에요. 정부기관 API 연동으로 정확한 정보를 얻을 수 있어서 정말 유용합니다."
            </div>
            <div className="testimonial-author">
              <strong>이○○ 님</strong>
              <span>농업교육 전문가</span>
            </div>
          </div>
          <div className="testimonial-card">
            <div className="testimonial-content">
              "농촌 관광 분야에서 국제협력을 통해 새로운 기회를 발견할 수 있었습니다. 정말 혁신적인 플랫폼이에요."
            </div>
            <div className="testimonial-author">
              <strong>박○○ 님</strong>
              <span>농촌 관광 사업가</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function PlatformPage() {
  return (
    <main className="platform-page">
      <div className="container">
        <div className="page-header">
          <h1>통합 플랫폼</h1>
          <p>네 개의 핵심 플랫폼으로 구성된 슬로스트온니원 생태계</p>
        </div>
        {/* 플랫폼 상세 내용 */}
      </div>
    </main>
  )
}

function AboutPage() {
  return (
    <main className="about-page">
      <div className="container">
        <div className="page-header">
          <h1>회사 소개</h1>
          <p>느리지만 강한 우리의 이야기</p>
        </div>
        {/* 회사 소개 내용 */}
      </div>
    </main>
  )
}

function ContactPage() {
  return (
    <main className="contact-page">
      <div className="container">
        <div className="page-header">
          <h1>문의하기</h1>
          <p>함께 성장할 파트너를 찾습니다</p>
        </div>
        {/* 연락처 및 문의 폼 */}
      </div>
    </main>
  )
}

export default App
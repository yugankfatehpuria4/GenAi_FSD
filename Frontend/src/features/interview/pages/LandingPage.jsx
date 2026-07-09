import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../auth/hooks/useAuth';
import ThreeBackground from '../components/ThreeBackground';
import '../style/landing.scss';

const LandingPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeFaq, setActiveFaq] = useState(null);
  const [simStep, setSimStep] = useState(0);

  // Auto-playing mockup matching simulation
  useEffect(() => {
    const timer = setInterval(() => {
      setSimStep((prev) => (prev + 1) % 4);
    }, 2800);
    return () => clearInterval(timer);
  }, []);

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const FAQS = [
    {
      question: "How does the AI customize the questions?",
      answer: "We feed both your target job description and your profile credentials (resume/self-description) into the Gemini model. It evaluates missing competencies and constructs technical and behavioral questions designed to test those exact areas, matching standard industry interviewer intentions."
    },
    {
      question: "What makes the tailored resume PDF 'ATS-friendly'?",
      answer: "Applicant Tracking Systems (ATS) scan for matching vocabulary and structural clarity. The generated HTML format highlights relevant keywords, aligns with clean layout geometry, and outputs direct textual structures that parser algorithms can process without losing formatting."
    },
    {
      question: "Is there a limit to how many plans I can generate?",
      answer: "During this early release, users can generate as many preparation plans as needed. Each plan is tracked in your dashboard history, allowing you to easily view, manage, and toggle between target positions."
    }
  ];

  return (
    <div className="landing-page">
      {/* 3D Interactive WebGL Canvas */}
      <ThreeBackground />

      {/* Global Glow Elements */}
      <div className="bg-glow bg-glow--primary"></div>
      <div className="bg-glow bg-glow--accent"></div>

      {/* Glassmorphic Navbar */}
      <nav className="landing-nav">
        <div className="landing-nav__container">
          <Link to="/" className="landing-nav__logo">
            <span className="logo-spark">✦</span> InterviewMaster
          </Link>
          <div className="landing-nav__actions">
            {user ? (
              <button onClick={() => navigate('/dashboard')} className="button primary-button">
                Go to Dashboard
              </button>
            ) : (
              <>
                <Link to="/login" className="nav-link">Sign In</Link>
                <Link to="/register" className="button primary-button">Get Started</Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="hero-section">
        <div className="hero-container">
          <div className="hero-content">
            <div className="hero-badge">⚡ AI-Powered Interview Preparation</div>
            <h1 className="hero-title">
              Ace Your Next Tech Interview With <span className="highlight-gradient">AI Precision</span>
            </h1>
            <p className="hero-subtitle">
              Upload your resume, paste any job description, and instantly receive custom mock questions, target skill gaps, a 5-day study plan, and a tailored ATS-friendly resume.
            </p>
            <div className="hero-ctas">
              {user ? (
                <button onClick={() => navigate('/dashboard')} className="button primary-button button--large">
                  Open Your Dashboard ➜
                </button>
              ) : (
                <Link to="/register" className="button primary-button button--large">
                  Start Preparing Free ➜
                </Link>
              )}
              <a href="#features" className="button secondary-button button--large">
                See How It Works
              </a>
            </div>
          </div>

          {/* Interactive Simulation Dashboard (ATS Mockup) */}
          <div className="hero-visual">
            <div className="glass-panel simulation-card">
              <div className="simulation-header">
                <div className="window-dots">
                  <span></span><span></span><span></span>
                </div>
                <div className="window-title">AI Matching Simulator.exe</div>
              </div>
              <div className="simulation-body">
                <div className="sim-terminal">
                  <div className={`terminal-line ${simStep >= 0 ? 'active' : ''}`}>
                    <span className="term-prompt">&gt;</span> Reading candidate profile...
                    {simStep >= 0 && <span className="term-status success">SUCCESS</span>}
                  </div>
                  <div className={`terminal-line ${simStep >= 1 ? 'active' : ''}`}>
                    <span className="term-prompt">&gt;</span> Cross-referencing Job Description...
                    {simStep >= 1 && <span className="term-status success">87% RELEVANCE</span>}
                  </div>
                  <div className={`terminal-line ${simStep >= 2 ? 'active' : ''}`}>
                    <span className="term-prompt">&gt;</span> Checking critical skill gaps...
                    {simStep >= 2 && <span className="term-status warning">3 LACKING COMPETENCIES</span>}
                  </div>
                  <div className={`terminal-line ${simStep >= 3 ? 'active' : ''}`}>
                    <span className="term-prompt">&gt;</span> Rewriting tailored resume PDF...
                    {simStep >= 3 && <span className="term-status success">COMPILED</span>}
                  </div>
                </div>

                <div className="sim-visual-grid">
                  <div className="sim-metric">
                    <span className="sim-metric__label">Match Score</span>
                    <span className="sim-metric__val gradient-text">84%</span>
                  </div>
                  <div className="sim-metric">
                    <span className="sim-metric__label">Lacking Skills</span>
                    <span className="sim-metric__val danger-text">GraphQL, Redis</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Features Grid Section */}
      <section id="features" className="features-section">
        <div className="section-header">
          <h2 className="section-title">Everything You Need to Succeed</h2>
          <p className="section-subtitle">We analyze your background against your target role to deliver four key assets.</p>
        </div>

        <div className="features-grid">
          <div className="glass-panel feature-card">
            <div className="feature-icon">📁</div>
            <h3 className="feature-card__title">ATS Resume Tailor</h3>
            <p className="feature-card__text">
              Our AI parses your existing resume and rewrites the content to align perfectly with ATS search criteria, highlighting your experiences with matching keywords.
            </p>
          </div>

          <div className="glass-panel feature-card">
            <div className="feature-icon">❓</div>
            <h3 className="feature-card__title">Curated Mock Practice</h3>
            <p className="feature-card__text">
              Practice with custom technical and behavioral questions based on your profile weaknesses, detailing the interviewer's exact intentions and answer guidelines.
            </p>
          </div>

          <div className="glass-panel feature-card">
            <div className="feature-icon">📅</div>
            <h3 className="feature-card__title">5-Day Roadmap</h3>
            <p className="feature-card__text">
              Get an organized day-by-day checklist to structure your studying process. Focus on what matters most instead of feeling overwhelmed by extensive topics.
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Step Timeline */}
      <section className="timeline-section">
        <div className="section-header">
          <h2 className="section-title">The Three-Step Prep Pipeline</h2>
          <p className="section-subtitle">Here is the exact workflow of the tool.</p>
        </div>

        <div className="timeline-container">
          <div className="timeline-step">
            <div className="step-number">1</div>
            <h3 className="step-title">Upload Profile Details</h3>
            <p className="step-text">Provide your existing PDF resume or write a simple paragraph detailing your skills and background.</p>
          </div>
          <div className="timeline-step">
            <div className="step-number">2</div>
            <h3 className="step-title">Enter Target Role</h3>
            <p className="step-text">Paste the target job description. The AI compares both inputs in under 30 seconds.</p>
          </div>
          <div className="timeline-step">
            <div className="step-number">3</div>
            <h3 className="step-title">Review & Tailor</h3>
            <p className="step-text">Access your custom dashboards to study questions, learn gaps, and download your tailored resume PDF.</p>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="faq-section">
        <div className="section-header">
          <h2 className="section-title">Frequently Asked Questions</h2>
          <p className="section-subtitle">Got questions? We've got answers.</p>
        </div>

        <div className="faq-container">
          {FAQS.map((faq, idx) => (
            <div key={idx} className="glass-panel faq-item">
              <button onClick={() => toggleFaq(idx)} className="faq-question">
                <span>{faq.question}</span>
                <span className="faq-toggle">{activeFaq === idx ? '−' : '+'}</span>
              </button>
              <div className={`faq-answer ${activeFaq === idx ? 'open' : ''}`}>
                <p>{faq.answer}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="cta-banner">
        <div className="cta-content">
          <h2 className="cta-title">Ready to Ace Your Next Interview?</h2>
          <p className="cta-subtitle">Join thousands of software engineers using AI to optimize their prep and stand out.</p>
          <div className="cta-buttons">
            {user ? (
              <button onClick={() => navigate('/dashboard')} className="button primary-button button--large">
                Open Dashboard Now
              </button>
            ) : (
              <Link to="/register" className="button primary-button button--large">
                Create Free Account
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <p>© 2026 InterviewMaster. AI-Powered Interview Preparation Platform.</p>
        <div className="footer-links">
          <a href="#">Privacy Policy</a>
          <a href="#">Terms of Service</a>
          <a href="#">Help Center</a>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;

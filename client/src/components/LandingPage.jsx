
import { Link } from "react-router-dom";
import "./LandingPage.css";

function LandingPage() {
  return (
    <main className="landing-page">
      {/* Navigation */}
      <header className="landing-navbar">
        <Link to="/" className="landing-brand">
          <img src="/CSexitprep.png" alt="CS ExitPrep" />
          <span>
            CS <strong>ExitPrep</strong>
          </span>
        </Link>

        <nav className="landing-nav-links">
          <Link to="/" className="active">
            Home
          </Link>
          <Link to="/features">Features</Link>
          <Link to="/about">About</Link>
          <Link to="/learning">Learning</Link>
        </nav>

        <Link to="/login" className="landing-get-started">
          Get Started <span>→</span>
        </Link>
      </header>

      {/* Main Hero */}
      <section className="landing-hero">
        <div className="landing-hero-content">
          <span className="landing-eyebrow">
            YOUR JOURNEY TO COMPUTER SCIENCE EXCELLENCE
          </span>

          <h1>
            Prepare smarter.
            <br />
            <span>Achieve more.</span>
          </h1>

          <p>
            Your complete platform for Ethiopian Computer Science National
            Exit Examination preparation. Learn concepts, practice questions,
            take mock exams, and track your progress.
          </p>

          <div className="landing-hero-actions">
            <Link to="/login" className="landing-primary-button">
              Get Started <span>→</span>
            </Link>

            <Link to="/features" className="landing-secondary-button">
              Explore Features
            </Link>
          </div>

          <div className="landing-trust-line">
            <span>CURRICULUM-BASED LEARNING</span>
            <span>•</span>
            <span>SMART PRACTICE</span>
            <span>•</span>
            <span>PROGRESS TRACKING</span>
          </div>
        </div>

        {/* Learning Preview */}
        <div className="landing-hero-visual">
          <div className="landing-visual-card">
            <div className="visual-card-header">
              <span>YOUR LEARNING SPACE</span>
              <span className="visual-status">● READY</span>
            </div>

            <div className="visual-main-icon">CS</div>

            <h3>Learn. Practice. Excel.</h3>

            <p>
              Everything you need to prepare for your next academic milestone.
            </p>

            <div className="visual-feature">
              <span>01</span>
              <div>
                <strong>Question Bank</strong>
                <small>Explore questions by topic</small>
              </div>
            </div>

            <div className="visual-feature">
              <span>02</span>
              <div>
                <strong>Practice Center</strong>
                <small>Strengthen your understanding</small>
              </div>
            </div>

            <div className="visual-feature">
              <span>03</span>
              <div>
                <strong>Mock Examinations</strong>
                <small>Evaluate your readiness</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Footer */}
      <footer className="landing-footer">
        <strong>CS ExitPrep</strong>
        <span>Learn with purpose. Prepare with confidence.</span>
        <span>© {new Date().getFullYear()} CS ExitPrep</span>
      </footer>
    </main>
  );
}

export default LandingPage;

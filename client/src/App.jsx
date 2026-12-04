import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import SessionLoader from "./components/SessionLoader";

import VerifyEmail from "./components/VerifyEmail";
import DashboardLayout from "./components/DashboardLayout";
import AdminDashboard from "./components/AdminDashboard";
import Login from "./components/Login";
import LandingPage from "./components/LandingPage";
import ResetPassword from "./components/ResetPassword";

import { AuthProvider, useAuth } from "./context/AuthContext";

import "./App.css";
import "./components/LandingPage.css";

// Redirect authenticated users to their dashboards.
function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return <SessionLoader />;
  }

  if (user?.role === "admin") {
    return <AdminDashboard />;
  }

  if (user) {
    return <DashboardLayout />;
  }

  return <LandingPage />;
}

// Login page routing.
function LoginRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Checking your session...</div>;
  }

  if (user?.role === "admin") {
    return <AdminDashboard />;
  }

  if (user) {
    return <DashboardLayout />;
  }

  return <Login />;
}

// Public page routing.
function PublicRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Checking your session...</div>;
  }

  if (user?.role === "admin") {
    return <AdminDashboard />;
  }

  if (user) {
    return <DashboardLayout />;
  }

  return children;
}

// Shared navigation for public information pages.
function PublicPageLayout({ eyebrow, title, description, children }) {
  return (
    <main className="landing-page">
      <header className="landing-navbar">
        <Link to="/" className="landing-brand">
          <img src="/CSexitprep.png" alt="CS ExitPrep" />
          <span>
            CS <strong>ExitPrep</strong>
          </span>
        </Link>

        <nav className="landing-nav-links">
          <Link to="/">Home</Link>
          <Link to="/features">Features</Link>
          <Link to="/about">About</Link>
          <Link to="/learning">Learning</Link>
        </nav>

        <Link to="/login" className="landing-get-started">
          Get Started <span>→</span>
        </Link>
      </header>

      <section className="landing-features">
        <div className="landing-section-heading">
          <span>{eyebrow}</span>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>

        {children}
      </section>

      <footer className="landing-footer">
        <strong>CS ExitPrep</strong>
        <span>Learn with purpose. Prepare with confidence.</span>
        <span>© {new Date().getFullYear()} CS ExitPrep</span>
      </footer>
    </main>
  );
}

// Features page.
function FeaturesPage() {
  const features = [
    {
      number: "01",
      title: "Question Bank",
      description:
        "Explore Computer Science questions organized by themes, courses, and topics.",
    },
    {
      number: "02",
      title: "Practice Center",
      description:
        "Practice questions and strengthen your understanding with explanations.",
    },
    {
      number: "03",
      title: "Mock Examinations",
      description:
        "Evaluate your examination readiness with structured practice exams.",
    },
    {
      number: "04",
      title: "AI Tutor",
      description:
        "Get additional learning support while studying Computer Science.",
    },
    {
      number: "05",
      title: "Learning Materials",
      description: "Access organized educational resources for your studies.",
    },
    {
      number: "06",
      title: "Progress Tracking",
      description:
        "Monitor your learning activity and follow your improvement.",
    },
  ];

  return (
    <PublicPageLayout
      eyebrow="EXPLORE OUR PLATFORM"
      title="Everything you need to prepare."
      description="Discover the tools designed to support your Computer Science Exit Examination preparation."
    >
      <div className="landing-feature-grid">
        {features.map((feature) => (
          <article className="landing-feature-card" key={feature.number}>
            <span>{feature.number}</span>
            <h3>{feature.title}</h3>
            <p>{feature.description}</p>
          </article>
        ))}
      </div>

      <div className="landing-hero-actions">
        <Link to="/login" className="landing-primary-button">
          Get Started →
        </Link>
        <Link to="/" className="landing-secondary-button">
          Back to Home
        </Link>
      </div>
    </PublicPageLayout>
  );
}

// About page.
function AboutPage() {
  return (
    <PublicPageLayout
      eyebrow="ABOUT CS EXITPREP"
      title="Built for your academic success."
      description="A learning platform focused on helping Ethiopian Computer Science students prepare for their National Exit Examination."
    >
      <div className="landing-about">
        <h2>Our Mission</h2>
        <p>
          CS ExitPrep brings curriculum-based learning, examination practice,
          learning resources, and progress tracking together in one platform.
        </p>

        <h2>Our Approach</h2>
        <p>
          We organize learning around Computer Science themes, courses, and
          topics so students can study systematically and identify areas where
          they need more practice.
        </p>

        <div className="landing-hero-actions">
          <Link to="/learning" className="landing-primary-button">
            Explore Learning →
          </Link>
          <Link to="/" className="landing-secondary-button">
            Back to Home
          </Link>
        </div>
      </div>
    </PublicPageLayout>
  );
}

// Learning page.
function LearningPage() {
  const steps = [
    {
      number: "01",
      title: "Explore the Curriculum",
      description: "Navigate Computer Science themes, courses, and topics.",
    },
    {
      number: "02",
      title: "Study and Practice",
      description:
        "Build understanding through questions and learning materials.",
    },
    {
      number: "03",
      title: "Test Your Readiness",
      description: "Use mock examinations to evaluate your knowledge.",
    },
    {
      number: "04",
      title: "Track Your Progress",
      description:
        "Review your performance and identify areas for improvement.",
    },
  ];

  return (
    <PublicPageLayout
      eyebrow="YOUR LEARNING JOURNEY"
      title="Learn. Practice. Improve."
      description="Follow a structured learning journey as you prepare for your Computer Science National Exit Examination."
    >
      <div className="landing-feature-grid">
        {steps.map((step) => (
          <article className="landing-feature-card" key={step.number}>
            <span>{step.number}</span>
            <h3>{step.title}</h3>
            <p>{step.description}</p>
          </article>
        ))}
      </div>

      <div className="landing-hero-actions">
        <Link to="/login" className="landing-primary-button">
          Start Learning →
        </Link>
        <Link to="/" className="landing-secondary-button">
          Back to Home
        </Link>
      </div>
    </PublicPageLayout>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<AppContent />} />

          <Route path="/login" element={<LoginRoute />} />

          <Route
            path="/features"
            element={
              <PublicRoute>
                <FeaturesPage />
              </PublicRoute>
            }
          />

          <Route
            path="/about"
            element={
              <PublicRoute>
                <AboutPage />
              </PublicRoute>
            }
          />

          <Route
            path="/learning"
            element={
              <PublicRoute>
                <LearningPage />
              </PublicRoute>
            }
          />

          <Route path="/reset-password/:token" element={<ResetPassword />} />

          <Route path="/verify-email/:token" element={<VerifyEmail />} />

          <Route path="*" element={<AppContent />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

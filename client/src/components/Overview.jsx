import { useEffect, useState } from "react";
import "./Overview.css";

import {
  getStudentDashboard,
  getCurriculum,
  getStudentProfile,
} from "../services/api";
const stats = [
  {
    title: "Answers Submitted",
    value: "0",
    detail: "Start building your knowledge",
    icon: "layers",
    color: "blue",
  },
  {
    title: "Correct Answers",
    value: "0",
    detail: "Keep improving your accuracy",
    icon: "clipboard",
    color: "purple",
  },
  {
    title: "Average Score",
    value: "0%",
    detail: "Your overall practice accuracy",
    icon: "target",
    color: "green",
  },
  {
    title: "Incorrect Answers",
    value: "0",
    detail: "Every mistake is a learning opportunity",
    icon: "clock",
    color: "orange",
  },
];

function OverviewIcon({ name }) {
  const icons = {
    layers: (
      <>
        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
        <path d="m3 12 9 5 9-5" />
        <path d="m3 16 9 5 9-5" />
      </>
    ),
    clipboard: (
      <>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4V2h6v2M9 12h6M9 16h4" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    arrow: (
      <>
        <path d="M5 12h14M13 6l6 6-6 6" />
      </>
    ),
    book: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5v-13Z" />
        <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20M9 7h7M9 11h7" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    sparkles: (
      <>
        <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
        <path d="m19 14 1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}

function Overview() {
  // Store real student dashboard data
  const [dashboard, setDashboard] = useState(null);
  const [curriculum, setCurriculum] = useState([]);
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Load student dashboard data from the backend
  const loadDashboard = async () => {
    setIsLoading(true);
    setError("");

    try {
      const [dashboardResponse, profileResponse] = await Promise.all([
        getStudentDashboard(),
        getStudentProfile(),
      ]);

      setDashboard(dashboardResponse.dashboard);
      setProfile(profileResponse.profile);

      // Fetch the real curriculum
      const curriculumResponse = await getCurriculum();

      setCurriculum(curriculumResponse.curriculum || []);
    } catch (error) {
      console.error("Failed to load student dashboard:", error);
      setError(error.message || "Failed to load dashboard data.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  // Show loading state while fetching dashboard data
  if (isLoading) {
    return (
      <div className="overview-loading">
        <div className="loading-spinner" />
        <h2>Loading your dashboard...</h2>
        <p>Preparing your learning overview.</p>
      </div>
    );
  }

  // Show error if dashboard data could not be loaded
  if (error) {
    return (
      <div className="overview-error">
        <OverviewIcon name="target" />

        <h2>Unable to load your dashboard</h2>

        <p>{error}</p>

        <p>Please try loading your dashboard again.</p>

        <button
          type="button"
          className="overview-retry-button"
          onClick={loadDashboard}
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="overview">
      {/* WELCOME HERO */}
      <section className="overview-hero">
        <div className="hero-decoration hero-decoration-one" />
        <div className="hero-decoration hero-decoration-two" />

        <div className="hero-content">
          <div className="hero-eyebrow">
            <OverviewIcon name="sparkles" />
            <span>YOUR LEARNING COMMAND CENTER</span>
          </div>

          <h1>
            Welcome back,
            <br />
            <span>{profile?.fullName || "Student"}.</span>
          </h1>

          <p>
            Prepare smarter, practice consistently, and build the confidence to
            succeed in your Computer Science National Exit Exam.
          </p>

          <div className="hero-actions">
            <div className="hero-primary-action">
              <OverviewIcon name="book" />
              <span>Start your preparation</span>
            </div>

            <div className="hero-secondary-action">
              Your future starts with one step.
            </div>
          </div>
        </div>

        <div className="hero-readiness">
          <div className="readiness-icon">
            <OverviewIcon name="target" />
          </div>

          <span className="readiness-label">EXAM READINESS</span>

          <h2>
            {(dashboard?.totalAttempts ?? 0) > 0
              ? `${dashboard.accuracy ?? 0}%`
              : "Not assessed"}
          </h2>

          <div className="readiness-track">
            <div
              style={{
                width: `${
                  (dashboard?.totalAttempts ?? 0) > 0
                    ? (dashboard.accuracy ?? 0)
                    : 0
                }%`,
              }}
            />
          </div>

          <p>
            {(dashboard?.totalAttempts ?? 0) > 0
              ? `Based on ${dashboard.totalAttempts} submitted answers. This is a practice accuracy indicator, not a full exam-readiness assessment.`
              : "Complete some practice questions to see your initial performance here."}
          </p>

          <div className="readiness-footer">
            <span>
              {(dashboard?.totalAttempts ?? 0) > 0
                ? `${dashboard.totalAttempts} ANSWERS ANALYZED`
                : "YOUR STARTING POINT"}
            </span>

            <span>
              {(dashboard?.totalAttempts ?? 0) > 0
                ? "PRACTICE DATA"
                : "01 / BEGIN"}
            </span>
          </div>
        </div>
      </section>

      {/* STATISTICS */}
      <section className="overview-stats-section">
        <div className="overview-section-heading">
          <div>
            <span className="section-eyebrow">YOUR PERFORMANCE</span>
            <h2>Learning overview</h2>
            <p>Your preparation statistics will appear here.</p>
          </div>

          <span className="live-status">
            <span />
            YOUR DASHBOARD
          </span>
        </div>

        <div className="stats-grid">
          {stats.map((stat) => {
            const values = {
              "Answers Submitted": dashboard?.totalAttempts ?? 0,
              "Correct Answers": dashboard?.correctAnswers ?? 0,
              "Average Score": `${dashboard?.accuracy ?? 0}%`,
              "Incorrect Answers": dashboard?.incorrectAnswers ?? 0,
            };

            const details = {
              "Answers Submitted": "Total answers you have submitted",
              "Correct Answers": "Questions you have answered correctly",
              "Average Score": "Your overall practice accuracy",
              "Incorrect Answers": "Questions that need more practice",
            };

            return (
              <article className="stat-card" key={stat.title}>
                <div className={`stat-icon ${stat.color}`}>
                  <OverviewIcon name={stat.icon} />
                </div>

                <div className="stat-information">
                  <p>{stat.title}</p>
                  <h3>{values[stat.title]}</h3>
                  <span>{details[stat.title]}</span>
                </div>

                <div className="stat-card-decoration" />
              </article>
            );
          })}
        </div>
      </section>

      {/* LOWER DASHBOARD */}
      <div className="overview-lower-grid">
        {/* SUBJECTS */}
        <section className="overview-panel subjects-panel">
          <div className="panel-heading">
            <div>
              <span className="section-eyebrow">YOUR CURRICULUM</span>
              <h2>Explore your subjects</h2>
              <p>Build a strong foundation across your CS topics.</p>
            </div>

            <div className="panel-heading-icon">
              <OverviewIcon name="book" />
            </div>
          </div>

          <div className="subject-list">
            {curriculum.map((theme, index) => (
              <div className="subject-row" key={theme._id}>
                <div
                  className={`subject-avatar ${
                    ["blue", "purple", "green", "orange"][index % 4]
                  }`}
                >
                  {theme.code
                    ?.split("_")
                    .map((word) => word[0])
                    .join("")
                    .slice(0, 2)}
                </div>

                {(() => {
                  const themePerformance = dashboard?.themePerformance?.find(
                    (item) => String(item.themeId) === String(theme._id),
                  );

                  return (
                    <div className="subject-details">
                      <strong>{theme.name}</strong>

                      <span>
                        {theme.subjects?.length || 0}{" "}
                        {theme.subjects?.length === 1 ? "subject" : "subjects"}{" "}
                        available
                      </span>

                      <span>
                        Theme: {themePerformance?.totalAttempts ?? 0} answers
                        submitted
                        {" · "}
                        {themePerformance?.accuracy ?? 0}% accuracy
                      </span>

                      {theme.subjects?.map((subject) => {
                        const performance = dashboard?.subjectPerformance?.find(
                          (item) =>
                            String(item.subjectId) === String(subject._id),
                        );

                        return (
                          <span key={subject._id}>
                            {subject.name}: {performance?.totalAttempts ?? 0}{" "}
                            answers
                            {" · "}
                            {performance?.accuracy ?? 0}% accuracy
                          </span>
                        );
                      })}
                    </div>
                  );
                })()}

                <span className="subject-status">
                  {theme.subjects?.length > 0 ? "Available" : "No subjects"}
                </span>

                <span className="subject-number">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
            ))}
          </div>

          <div className="panel-footer">
            <span>Start with one subject and keep progressing.</span>
            <OverviewIcon name="arrow" />
          </div>
        </section>

        {/* QUICK START */}
        <section className="overview-panel quick-start-panel">
          <div className="panel-heading">
            <div>
              <span className="section-eyebrow">GET STARTED</span>
              <h2>Your next steps</h2>
              <p>Everything you need to begin preparing.</p>
            </div>
          </div>

          <div className="quick-start-list">
            {/* DIAGNOSTIC / PRACTICE */}
            <div className="quick-start-item">
              <div className="quick-icon blue">
                <OverviewIcon name="clipboard" />
              </div>

              <div>
                <strong>
                  {(dashboard?.totalAttempts ?? 0) > 0
                    ? "Practice started"
                    : "Take a diagnostic test"}
                </strong>

                <span>
                  {(dashboard?.totalAttempts ?? 0) > 0
                    ? "You have started building your knowledge."
                    : "Discover your starting knowledge level."}
                </span>
              </div>
            </div>

            {/* QUESTION BANK */}
            <div className="quick-start-item">
              <div className="quick-icon purple">
                <OverviewIcon name="book" />
              </div>

              <div>
                <strong>Explore the question bank</strong>

                <span>
                  {dashboard?.totalAttempts ?? 0} answers submitted so far.
                </span>
              </div>
            </div>

            {/* STUDY PROGRESS */}
            <div className="quick-start-item">
              <div className="quick-icon green">
                <OverviewIcon name="calendar" />
              </div>

              <div>
                <strong>Review your study progress</strong>

                <span>
                  Current practice accuracy: {dashboard?.accuracy ?? 0}%.
                </span>
              </div>
            </div>
          </div>

          <div className="quick-start-note">
            <OverviewIcon name="sparkles" />
            <span>Consistency is the key to exam confidence.</span>
          </div>
        </section>
      </div>

      {/* BOTTOM BANNER */}
      <section className="overview-bottom-banner">
        <div className="bottom-banner-icon">
          <OverviewIcon name="target" />
        </div>

        <div>
          <h2>
            {(dashboard?.totalAttempts ?? 0) === 0
              ? "Your journey starts here."
              : (dashboard?.accuracy ?? 0) >= 80
                ? "Excellent progress. Keep going!"
                : (dashboard?.accuracy ?? 0) >= 50
                  ? "You're making progress!"
                  : "Every practice session counts."}
          </h2>

          <p>
            {(dashboard?.totalAttempts ?? 0) === 0
              ? "Start practicing questions to discover your strengths."
              : `You've submitted ${dashboard.totalAttempts} answers with ${dashboard.accuracy}% accuracy. Keep practicing across all six themes.`}
          </p>
        </div>

        <div className="bottom-banner-mark">CS</div>
      </section>
    </div>
  );
}

export default Overview;

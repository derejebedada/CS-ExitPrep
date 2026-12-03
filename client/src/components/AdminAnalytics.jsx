
import { useEffect, useState } from "react";
import { getAdminAnalytics } from "../services/api";
import "./AdminAnalytics.css";

const formatNumber = (value) =>
  new Intl.NumberFormat().format(value || 0);

const AdminAnalytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getAdminAnalytics();
        setAnalytics(response.analytics);
      } catch (err) {
        setError(err.message || "Failed to load analytics.");
      } finally {
        setLoading(false);
      }
    };

    loadAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="analytics-state">
        <div className="analytics-spinner" />
        <p>Loading platform analytics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-error">
        <h3>Unable to load analytics</h3>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>
          Try Again
        </button>
      </div>
    );
  }

  if (!analytics) return null;

  const { students, questions, practice, exams, aiQuestions } = analytics;

  const registrationMaximum = Math.max(
    1,
    ...analytics.registrationTrend.map((item) => item.registrations)
  );

  const practiceMaximum = Math.max(
    1,
    ...practice.dailyActivity.map((item) => item.attempts)
  );

  const difficultyColors = {
    easy: "#22c55e",
    medium: "#f59e0b",
    hard: "#ef4444",
  };

  return (
    <div className="admin-analytics">
      <div className="analytics-header">
        <div>
          <span className="analytics-eyebrow">PLATFORM INSIGHTS</span>
          <h2>Analytics Overview</h2>
          <p>
            Monitor student engagement, learning performance, and platform
            growth.
          </p>
        </div>

        <div className="analytics-period">
          <span className="period-dot" />
          Last 30 Days
        </div>
      </div>

      {/* STUDENT STATISTICS */}
      <section className="analytics-section">
        <h3>Student Statistics</h3>

        <div className="analytics-stat-grid">
          <StatCard
            label="Total Students"
            value={students.total}
            icon="👥"
            color="blue"
          />
          <StatCard
            label="Active Accounts"
            value={students.active}
            icon="🟢"
            color="green"
          />
          <StatCard
            label="Inactive Accounts"
            value={students.inactive}
            icon="⏸️"
            color="orange"
          />
        </div>
      </section>

      {/* QUESTION STATISTICS */}
      <section className="analytics-section">
        <h3>Question Bank Statistics</h3>

        <div className="analytics-stat-grid">
          <StatCard
            label="Total Questions"
            value={questions.total}
            icon="📚"
            color="blue"
          />
          <StatCard
            label="Published Questions"
            value={questions.published}
            icon="✅"
            color="green"
          />
          <StatCard
            label="Pending Questions"
            value={questions.pending}
            icon="📝"
            color="orange"
          />
        </div>

        <div className="analytics-panel">
          <h4>Questions by Difficulty</h4>

          {questions.byDifficulty.length === 0 ? (
            <EmptyMessage />
          ) : (
            questions.byDifficulty.map((item) => {
              const percentage = questions.total
                ? (item.count / questions.total) * 100
                : 0;

              return (
                <div className="analytics-bar-row" key={item.difficulty}>
                  <div className="analytics-bar-label">
                    <span>{item.difficulty || "Unassigned"}</span>
                    <strong>{item.count}</strong>
                  </div>

                  <div className="analytics-bar-track">
                    <div
                      className="analytics-bar-fill"
                      style={{
                        width: `${percentage}%`,
                        background:
                          difficultyColors[item.difficulty] || "#64748b",
                      }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="analytics-panel">
          <h4>Questions by Subject</h4>

          {questions.bySubject.length === 0 ? (
            <EmptyMessage />
          ) : (
            questions.bySubject.map((item) => (
              <div className="analytics-bar-row" key={item.subject}>
                <div className="analytics-bar-label">
                  <span>{item.subject}</span>
                  <strong>{item.count}</strong>
                </div>

                <div className="analytics-bar-track">
                  <div
                    className="analytics-bar-fill subject-fill"
                    style={{
                      width: `${
                        questions.total
                          ? (item.count / questions.total) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* PRACTICE PERFORMANCE */}
      <section className="analytics-section">
        <h3>Practice Performance</h3>

        <div className="analytics-stat-grid">
          <StatCard
            label="Total Attempts"
            value={practice.totalAttempts}
            icon="✍️"
            color="blue"
          />
          <StatCard
            label="Correct Answers"
            value={practice.correctAttempts}
            icon="🎯"
            color="green"
          />
          <StatCard
            label="Incorrect Answers"
            value={practice.incorrectAttempts}
            icon="📊"
            color="orange"
          />
          <StatCard
            label="Practice Accuracy"
            value={`${practice.accuracy}%`}
            icon="🏆"
            color="purple"
          />
        </div>

        <div className="analytics-panel">
          <h4>Daily Practice Activity</h4>

          {practice.dailyActivity.length === 0 ? (
            <EmptyMessage />
          ) : (
            <div className="analytics-chart">
              {practice.dailyActivity.map((item) => (
                <div
                  className="analytics-chart-column"
                  key={item.date}
                  title={`${item.date}: ${item.attempts} attempts`}
                >
                  <div className="analytics-chart-bar-area">
                    <div
                      className="analytics-chart-bar practice-chart-bar"
                      style={{
                        height: `${
                          (item.attempts / practiceMaximum) * 100
                        }%`,
                      }}
                    />
                  </div>
                  <span>
                    {new Date(`${item.date}T00:00:00`).getDate()}
                  </span>
                </div>
              ))}
            </div>
          )}

          <p className="analytics-chart-caption">
            Daily attempts over the last 30 days. Hover over a bar to see its
            date and count.
          </p>
        </div>
      </section>

      {/* EXAM PERFORMANCE */}
      <section className="analytics-section">
        <h3>Mock Examination Performance</h3>

        <div className="analytics-stat-grid">
          <StatCard
            label="Completed Exams"
            value={exams.completed}
            icon="📋"
            color="green"
          />
          <StatCard
            label="In-progress Exams"
            value={exams.inProgress}
            icon="⏳"
            color="orange"
          />
          <StatCard
            label="Average Accuracy"
            value={`${exams.averageAccuracy}%`}
            icon="🎓"
            color="purple"
          />
        </div>

        <div className="analytics-panel">
          <h4>Exams by Type</h4>

          {exams.byType.length === 0 ? (
            <EmptyMessage />
          ) : (
            exams.byType.map((item) => (
              <div className="analytics-bar-row" key={item.examType}>
                <div className="analytics-bar-label">
                  <span>{item.examType} exam</span>
                  <strong>{item.count}</strong>
                </div>

                <div className="analytics-bar-track">
                  <div
                    className="analytics-bar-fill exam-fill"
                    style={{
                      width: `${
                        exams.completed
                          ? (item.count / exams.completed) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* STUDENT REGISTRATION */}
      <section className="analytics-section">
        <h3>Student Growth</h3>

        <div className="analytics-panel">
          <h4>Daily Student Registrations</h4>

          <div className="analytics-chart">
            {analytics.registrationTrend.map((item) => (
              <div
                className="analytics-chart-column"
                key={item.date}
                title={`${item.date}: ${item.registrations} registrations`}
              >
                <div className="analytics-chart-bar-area">
                  <div
                    className="analytics-chart-bar registration-chart-bar"
                    style={{
                      height: `${
                        (item.registrations / registrationMaximum) * 100
                      }%`,
                    }}
                  />
                </div>
                <span>
                  {new Date(`${item.date}T00:00:00`).getDate()}
                </span>
              </div>
            ))}
          </div>

          <p className="analytics-chart-caption">
            New student registrations over the last 30 days.
          </p>
        </div>
      </section>

      {/* CHALLENGING TOPICS */}
      <section className="analytics-section">
        <h3>Most Challenging Topics</h3>

        <div className="analytics-panel">
          {analytics.challengingTopics.length === 0 ? (
            <EmptyMessage />
          ) : (
            <div className="analytics-table-wrapper">
              <table className="analytics-table">
                <thead>
                  <tr>
                    <th>Topic</th>
                    <th>Attempts</th>
                    <th>Correct</th>
                    <th>Accuracy</th>
                  </tr>
                </thead>

                <tbody>
                  {analytics.challengingTopics.map((item, index) => (
                    <tr key={`${item.topic}-${index}`}>
                      <td>{item.topic || "Unassigned"}</td>
                      <td>{formatNumber(item.totalAttempts)}</td>
                      <td>{formatNumber(item.correctAttempts)}</td>
                      <td>
                        <span className="analytics-accuracy">
                          {item.accuracy}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* AI QUESTION STATISTICS */}
      <section className="analytics-section">
        <h3>AI Question Statistics</h3>

        <div className="analytics-stat-grid">
          <StatCard
            label="AI Questions"
            value={aiQuestions.total}
            icon="🤖"
            color="blue"
          />
          <StatCard
            label="Pending Review"
            value={aiQuestions.pending}
            icon="⏳"
            color="orange"
          />
          <StatCard
            label="Approved"
            value={aiQuestions.approved}
            icon="✅"
            color="green"
          />
          <StatCard
            label="Rejected"
            value={aiQuestions.rejected}
            icon="❌"
            color="red"
          />
        </div>
      </section>
    </div>
  );
};

const StatCard = ({ label, value, icon, color }) => (
  <div className={`analytics-stat-card ${color}`}>
    <div className="analytics-stat-top">
      <span>{label}</span>
      <span className="analytics-stat-icon">{icon}</span>
    </div>
    <strong>{formatNumber(value)}</strong>
  </div>
);

const EmptyMessage = () => (
  <p className="analytics-empty">No data available yet.</p>
);

export default AdminAnalytics;

import { useEffect, useMemo, useState } from "react";
import {
  getMyAttempts,
  getMyStatistics,
  getPublishedLearningMaterials,
  getMyMaterialProgress,
} from "../services/api";
import "./Progress.css";

function Progress() {
  const [attempts, setAttempts] = useState([]);
  const [statistics, setStatistics] = useState({
    totalAttempts: 0,
    correctAnswers: 0,
    incorrectAnswers: 0,
    accuracy: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Learning material progress
  const [learningMaterials, setLearningMaterials] = useState([]);
  const [completedMaterialIds, setCompletedMaterialIds] = useState([]);

  // Load student practice and learning material progress
  const fetchProgress = async () => {
    try {
      setLoading(true);
      setError("");

      const [attemptData, statisticsData, materialsData, materialProgressData] =
        await Promise.all([
          getMyAttempts(),
          getMyStatistics(),
          getPublishedLearningMaterials(),
          getMyMaterialProgress(),
        ]);

      // Practice question progress
      setAttempts(attemptData.attempts || []);

      setStatistics(
        statisticsData.statistics || {
          totalAttempts: 0,
          correctAnswers: 0,
          incorrectAnswers: 0,
          accuracy: 0,
        },
      );

      // Published learning materials
      setLearningMaterials(materialsData.materials || []);

      // Saved completed learning materials
      const completedIds = [
        ...new Set(
          (materialProgressData.progress || [])
            .filter((record) => record.isCompleted && record.material)
            .map((record) => record.material._id),
        ),
      ];

      setCompletedMaterialIds(completedIds);
    } catch (error) {
      setError(error.message || "Unable to load your progress.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProgress();
  }, []);

  // Calculate performance for each subject
  const subjects = useMemo(() => {
    const subjectMap = {};

    attempts.forEach((attempt) => {
      const subjectName = attempt.question?.subject || "Uncategorized";

      if (!subjectMap[subjectName]) {
        subjectMap[subjectName] = {
          name: subjectName,
          total: 0,
          correct: 0,
        };
      }

      subjectMap[subjectName].total += 1;

      if (attempt.isCorrect) {
        subjectMap[subjectName].correct += 1;
      }
    });

    return Object.values(subjectMap)
      .map((subject) => ({
        ...subject,
        progress: Math.round((subject.correct / subject.total) * 100),
      }))
      .sort((a, b) => b.progress - a.progress);
  }, [attempts]);

  const strongestSubject = subjects[0] || null;
  const weakestSubject = subjects.length ? subjects[subjects.length - 1] : null;

  // ========================================
  // LEARNING MATERIAL PROGRESS CALCULATIONS
  // ========================================

  // Total published materials
  const totalLearningMaterials = learningMaterials.length;

  // Completed materials that are still published
  const completedLearningMaterials = completedMaterialIds.filter((materialId) =>
    learningMaterials.some((material) => material._id === materialId),
  ).length;

  // Remaining materials
  const remainingLearningMaterials = Math.max(
    0,
    totalLearningMaterials - completedLearningMaterials,
  );

  // Overall completion percentage
  const learningCompletionPercentage =
    totalLearningMaterials > 0
      ? Math.round((completedLearningMaterials / totalLearningMaterials) * 100)
      : 0;

  // Subject-by-subject completion
  const learningSubjectProgress = useMemo(() => {
    const subjectMap = {};

    learningMaterials.forEach((material) => {
      const subjectName = material.subject?.name || "Uncategorized";

      if (!subjectMap[subjectName]) {
        subjectMap[subjectName] = {
          name: subjectName,
          total: 0,
          completed: 0,
        };
      }

      subjectMap[subjectName].total += 1;

      if (completedMaterialIds.includes(material._id)) {
        subjectMap[subjectName].completed += 1;
      }
    });

    return Object.values(subjectMap)
      .map((subject) => ({
        ...subject,
        remaining: subject.total - subject.completed,
        percentage:
          subject.total > 0
            ? Math.round((subject.completed / subject.total) * 100)
            : 0,
      }))
      .sort((a, b) => b.percentage - a.percentage);
  }, [learningMaterials, completedMaterialIds]);

  const stats = [
    {
      label: "Questions Attempted",
      value: statistics.totalAttempts,
      icon: "✍️",
      color: "blue",
      note: "Total submitted answers",
    },
    {
      label: "Correct Answers",
      value: statistics.correctAnswers,
      icon: "✓",
      color: "green",
      note: "Questions answered correctly",
    },
    {
      label: "Incorrect Answers",
      value: statistics.incorrectAnswers,
      icon: "↗",
      color: "orange",
      note: "Questions to review",
    },
    {
      label: "Practice Accuracy",
      value: `${statistics.accuracy}%`,
      icon: "🎯",
      color: "purple",
      note: "Correct answers divided by attempts",
    },
  ];

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleString();
  };

  if (loading) {
    return (
      <section className="progress-page">
        <div className="activity-empty">
          <h3>Loading your progress...</h3>
          <p>Please wait while we retrieve your learning data.</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="progress-page">
        <div className="activity-empty">
          <h3>Unable to load progress</h3>
          <p>{error}</p>
          <button onClick={fetchProgress}>Try Again</button>
        </div>
      </section>
    );
  }

  return (
    <section className="progress-page">
      {/* Page Heading */}
      <div className="progress-heading">
        <div>
          <span className="progress-eyebrow">YOUR LEARNING ANALYTICS</span>
          <h1>My Progress</h1>
          <p>
            Understand your performance and improve your Computer Science
            knowledge.
          </p>
        </div>

        <div className="progress-date">
          <span>✦</span>
          CS EXIT EXAM PREPARATION
        </div>
      </div>

      {/* Overall Practice Accuracy */}
      <div className="readiness-banner">
        <div className="readiness-content">
          <span className="readiness-label">YOUR PRACTICE PERFORMANCE</span>

          <h2>
            {statistics.totalAttempts > 0
              ? "Your learning journey is progressing."
              : "Your journey is just beginning."}
          </h2>

          <p>
            Your practice accuracy is calculated from the questions you have
            submitted.
          </p>

          <div className="readiness-progress-info">
            <span>Practice accuracy</span>
            <strong>{statistics.accuracy}%</strong>
          </div>

          <div className="readiness-track">
            <div
              className="readiness-fill"
              style={{
                width: `${statistics.accuracy}%`,
              }}
            />
          </div>
        </div>

        <div className="readiness-visual">
          <div className="readiness-circle">
            <span>{statistics.accuracy}%</span>
            <small>ACCURACY</small>
          </div>
          <div className="readiness-decoration">✦</div>
        </div>
      </div>

      {/* ========================================
    LEARNING MATERIAL PROGRESS
======================================== */}

      <div className="learning-progress-section">
        <div className="progress-section-heading">
          <div>
            <span className="section-eyebrow">YOUR STUDY COMPLETION</span>
            <h2>Learning Materials Progress</h2>
            <p>Track how much of your learning content you have completed.</p>
          </div>

          <span className="subject-count">
            {learningCompletionPercentage}% COMPLETE
          </span>
        </div>

        {/* Overall Learning Progress */}
        <div className="learning-overview-card">
          <div className="learning-overview-info">
            <span>OVERALL COMPLETION</span>
            <h3>{learningCompletionPercentage}%</h3>
            <p>
              {completedLearningMaterials} of {totalLearningMaterials} materials
              completed
            </p>

            <div className="learning-progress-track">
              <div
                className="learning-progress-fill"
                style={{
                  width: `${learningCompletionPercentage}%`,
                }}
              />
            </div>
          </div>

          <div className="learning-overview-circle">
            <span>{learningCompletionPercentage}%</span>
            <small>COMPLETED</small>
          </div>
        </div>

        {/* Learning Statistics */}
        <div className="learning-material-stats">
          <article className="learning-material-stat">
            <span>📚</span>
            <h3>{totalLearningMaterials}</h3>
            <p>Total Materials</p>
          </article>

          <article className="learning-material-stat completed">
            <span>✓</span>
            <h3>{completedLearningMaterials}</h3>
            <p>Completed</p>
          </article>

          <article className="learning-material-stat remaining">
            <span>📖</span>
            <h3>{remainingLearningMaterials}</h3>
            <p>Remaining</p>
          </article>
        </div>

        {/* Subject Learning Progress */}
        <div className="learning-subject-section">
          <div className="progress-section-heading">
            <div>
              <h2>Progress by Subject</h2>
              <p>See your completion progress across each subject.</p>
            </div>
          </div>

          {learningSubjectProgress.length > 0 ? (
            <div className="learning-subject-list">
              {learningSubjectProgress.map((subject, index) => (
                <article className="learning-subject-card" key={subject.name}>
                  <div className="learning-subject-top">
                    <div>
                      <span className="learning-subject-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <h3>{subject.name}</h3>
                    </div>

                    <strong>{subject.percentage}%</strong>
                  </div>

                  <div className="learning-progress-track">
                    <div
                      className="learning-progress-fill"
                      style={{
                        width: `${subject.percentage}%`,
                      }}
                    />
                  </div>

                  <div className="learning-subject-details">
                    <span>{subject.completed} completed</span>

                    <span>{subject.remaining} remaining</span>

                    <span>{subject.total} total</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="activity-empty">
              <span>📚</span>
              <h3>No published learning materials yet</h3>
              <p>
                Learning progress will appear here when materials are published.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Statistics */}
      <div className="progress-stats-grid">
        {stats.map((stat) => (
          <article
            className={`progress-stat-card ${stat.color}`}
            key={stat.label}
          >
            <div className="progress-stat-top">
              <span className="progress-stat-icon">{stat.icon}</span>
              <span className="progress-stat-indicator">●</span>
            </div>

            <h3>{stat.value}</h3>
            <p>{stat.label}</p>
            <span className="progress-stat-note">{stat.note}</span>
          </article>
        ))}
      </div>

      {/* Subject Insights */}
      {subjects.length > 0 && (
        <div className="subject-insights">
          <article className="insight-card strongest">
            <div className="insight-icon">🏆</div>
            <div>
              <span>STRONGEST SUBJECT</span>
              <h3>{strongestSubject.name}</h3>
              <p>{strongestSubject.progress}% practice accuracy</p>
            </div>
          </article>

          <article className="insight-card weakest">
            <div className="insight-icon">📈</div>
            <div>
              <span>NEEDS MORE ATTENTION</span>
              <h3>{weakestSubject.name}</h3>
              <p>{weakestSubject.progress}% practice accuracy</p>
            </div>
          </article>
        </div>
      )}

      {/* Subject Performance */}
      <div className="subject-performance-section">
        <div className="progress-section-heading">
          <div>
            <span className="section-eyebrow">SUBJECT BREAKDOWN</span>
            <h2>Subject Performance</h2>
            <p>See how accurately you answer questions in each subject.</p>
          </div>

          <span className="subject-count">
            {String(subjects.length).padStart(2, "0")} SUBJECTS
          </span>
        </div>

        {subjects.length > 0 ? (
          <div className="subject-progress-grid">
            {subjects.map((subject, index) => (
              <article
                className="subject-progress-card blue"
                key={subject.name}
              >
                <div className="subject-progress-top">
                  <span className="subject-progress-icon">📚</span>
                  <span className="subject-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                <h3>{subject.name}</h3>

                <div className="subject-progress-details">
                  <span>
                    {subject.correct} / {subject.total} correct
                  </span>
                  <strong>{subject.progress}%</strong>
                </div>

                <div className="subject-progress-track">
                  <div
                    className="subject-progress-fill"
                    style={{
                      width: `${subject.progress}%`,
                    }}
                  />
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="activity-empty">
            <span>📚</span>
            <h3>No subject data yet</h3>
            <p>Answer practice questions to see your subject performance.</p>
          </div>
        )}
      </div>

      {/* Recent Activity */}
      <div className="progress-activity">
        <div>
          <span className="section-eyebrow">YOUR ACTIVITY</span>
          <h2>Recent Answer History</h2>
          <p>Review the questions you have recently attempted.</p>
        </div>

        {attempts.length > 0 ? (
          <div className="activity-list">
            {attempts.slice(0, 10).map((attempt) => (
              <article className="activity-empty" key={attempt._id}>
                <div>
                  <h3>
                    {attempt.question?.questionText ||
                      "Question no longer available"}
                  </h3>

                  <p>
                    {attempt.question?.subject || "Unknown subject"}
                    {" · "}
                    {attempt.question?.topic || "General topic"}
                  </p>

                  <p>
                    Selected option:{" "}
                    {["A", "B", "C", "D"][attempt.selectedAnswer] || "Unknown"}
                  </p>

                  <p>{formatDate(attempt.createdAt)}</p>
                </div>

                <strong
                  style={{
                    color: attempt.isCorrect ? "#16a34a" : "#dc2626",
                  }}
                >
                  {attempt.isCorrect ? "Correct" : "Incorrect"}
                </strong>
              </article>
            ))}
          </div>
        ) : (
          <div className="activity-empty">
            <span>📚</span>
            <h3>No activity yet</h3>
            <p>Complete practice questions to build your learning history.</p>
          </div>
        )}
      </div>

      <div className="progress-footer">
        <span>✦</span>
        Consistency is the foundation of exam success.
      </div>
    </section>
  );
}

export default Progress;

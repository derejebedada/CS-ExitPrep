import { useEffect, useState } from "react";
import {
  startMockExam,
  submitMockExam,
  getPublishedExams,
} from "../services/api";
import ExamInterface from "./ExamInterface";
import "./MockExams.css";
import LoadingScreen from "./LoadingScreen";

// Original examination formats
const defaultExams = [
  {
    id: 1,
    shortTitle: "Full Mock Exam",
    title: "Full Exit Examination",
    questions: 100,
    duration: "2 Hours",
    difficulty: "Advanced",
    category: "COMPLETE EXAM",
    icon: "▤",
    color: "blue",
    features: [
      "100 examination questions",
      "Blueprint-based question distribution",
      "Timed examination environment",
      "Detailed performance report",
    ],
  },
  {
    id: 2,
    shortTitle: "Quick Assessment",
    title: "Quick Assessment",
    questions: 20,
    duration: "30 Minutes",
    difficulty: "Mixed",
    category: "QUICK PRACTICE",
    icon: "◷",
    color: "purple",
    features: [
      "20 carefully selected questions",
      "Multiple difficulty levels",
      "Quick performance feedback",
      "Identify areas for improvement",
    ],
  },
  {
    id: 3,
    shortTitle: "Subject Exam",
    title: "Subject Assessment",
    questions: 30,
    duration: "45 Minutes",
    difficulty: "Custom",
    category: "SUBJECT FOCUSED",
    icon: "▣",
    color: "green",
    features: [
      "30 subject-based questions",
      "Choose your preferred subject",
      "Focused knowledge assessment",
      "Subject performance insights",
    ],
  },
];

function MockExams() {
  const [selectedExam, setSelectedExam] = useState(null);

  // Published exams loaded from the backend
  const [exams, setExams] = useState([]);
  const [isLoadingExams, setIsLoadingExams] = useState(true);
  const [examLoadError, setExamLoadError] = useState("");
  // Mock exam state
  const [examQuestions, setExamQuestions] = useState([]);
  const [examSessionId, setExamSessionId] = useState(null);
  const [examExpiresAt, setExamExpiresAt] = useState(null);
  const [isStartingExam, setIsStartingExam] = useState(false);
  const [examResult, setExamResult] = useState(null);
  const [isExamCompleted, setIsExamCompleted] = useState(false);
  const [examError, setExamError] = useState("");
  const [isExamActive, setIsExamActive] = useState(false);

  useEffect(() => {
    async function loadPublishedExams() {
      try {
        setIsLoadingExams(true);
        setExamLoadError("");

        const response = await getPublishedExams();

        const mappedExams = (response.exams || []).map((exam) => ({
          ...exam,

          // Keep the properties expected by the existing exam cards
          id: exam._id,
          questions: exam.totalQuestions,
          duration: `${exam.durationMinutes} Minutes`,
          difficulty: "Mixed",
          category:
            exam.type === "diagnostic" ? "DIAGNOSTIC EXAM" : "MOCK EXAM",
          icon: exam.type === "diagnostic" ? "◷" : "▤",
          color: "blue",

          features: [
            `${exam.totalQuestions} examination questions`,
            `${exam.durationMinutes} minute time limit`,
            "Blueprint-based question distribution",
            "Detailed performance report",
          ],
        }));

        setExams(mappedExams);
      } catch (error) {
        console.error("Failed to load published exams:", error);

        setExamLoadError(
          error.message || "Unable to load published examinations.",
        );
      } finally {
        setIsLoadingExams(false);
      }
    }

    loadPublishedExams();
  }, []);

  async function startExam(exam) {
    setIsStartingExam(true);
    setExamError("");

    try {
      // Subject assessment placeholder
      if (exam.id === 3) {
        setExamError("Subject selection will be added in the next step.");
        return;
      }

      // Determine whether this is an admin exam or an original exam
      const examData = exam._id
        ? { examId: exam._id }
        : {
            examType: exam.id === 1 ? "full" : "quick",
          };

      const response = await startMockExam(examData);

      setExamQuestions(response.questions);
      setExamSessionId(response.sessionId);
      setExamExpiresAt(response.expiresAt);

      setSelectedExam(exam);
      setIsExamActive(true);

      console.log("EXAM QUESTIONS:", response.questions);
      console.log("EXAM SESSION ID:", response.sessionId);
      console.log("EXAM EXPIRATION:", response.expiresAt);
    } catch (error) {
      console.error("Failed to start exam:", error);

      setExamError(
        error.message || "Unable to start the exam. Please try again.",
      );
    } finally {
      setIsStartingExam(false);
    }
  }

  async function handleSubmitExam(examData) {
    try {
      setExamError("");

      const response = await submitMockExam(examData);

      setExamResult(response.result);
      setIsExamActive(false);
      setIsExamCompleted(true);

      console.log("EXAM RESULT:", response.result);

      return true;
    } catch (error) {
      console.error("Failed to submit exam:", error);

      setExamError(
        error.response?.data?.message ||
          "Unable to submit your examination. Please try again.",
      );

      return false;
    }
  }

  function closeExamDetails() {
    setSelectedExam(null);
  }

  if (isExamActive && selectedExam) {
    return (
      <ExamInterface
        exam={selectedExam}
        questions={examQuestions}
        sessionId={examSessionId}
        expiresAt={examExpiresAt}
        onSubmit={handleSubmitExam}
      />
    );
  }

  if (isExamCompleted && examResult) {
    return (
      <section className="mock-exams">
        <h1>Examination Completed!</h1>
        <p>Your examination has been submitted successfully.</p>

        <h2>Examination Results</h2>

        <p>Total Questions: {examResult.totalQuestions}</p>
        <p>Correct Answers: {examResult.correctAnswers}</p>
        <p>Incorrect Answers: {examResult.incorrectAnswers}</p>
        <p>Accuracy: {examResult.accuracy}%</p>

        <button
          type="button"
          onClick={() => {
            setIsExamCompleted(false);
            setExamResult(null);
            setSelectedExam(null);
            setExamQuestions([]);
            setExamSessionId(null);
            setExamExpiresAt(null);
            setExamError("");
          }}
        >
          Back to Examinations
        </button>
      </section>
    );
  }

  return (
    <section className="mock-exams">
      {examError && <div className="exam-error">{examError}</div>}
      {/* PAGE HEADER */}
      <div className="mock-exams-heading">
        <div>
          <span className="mock-eyebrow">EXAMINATION CENTER</span>
          <h1>Mock Examinations</h1>
          <p>
            Experience exam-style challenges, measure your readiness, and
            prepare confidently for your national exit examination.
          </p>
        </div>

        <div className="mock-heading-icon">✦</div>
      </div>

      {/* EXAM INTRODUCTION BANNER */}
      <div className="mock-hero">
        <div className="mock-hero-content">
          <span className="mock-hero-label">YOUR EXAM JOURNEY STARTS HERE</span>

          <h2>Practice today. Succeed tomorrow.</h2>

          <p>
            Build exam confidence through structured assessments that help you
            understand your strengths and improve your weak areas.
          </p>

          <div className="mock-hero-points">
            <span>✓ Exam-focused practice</span>
            <span>✓ Timed assessments</span>
            <span>✓ Performance tracking</span>
          </div>
        </div>

        <div className="mock-hero-visual">
          <div className="mock-hero-circle">
            <div className="mock-hero-document">
              <span>CS</span>
              <div />
              <div />
              <div />
              <div />
              <strong>EXAM</strong>
            </div>
          </div>
          <span className="mock-hero-star">✦</span>
          <span className="mock-hero-orbit">✧</span>
        </div>
      </div>

      {/* EXAM OPTIONS */}
      <div className="mock-section-heading">
        <div>
          <span className="mock-section-label">CHOOSE YOUR CHALLENGE</span>
          <h2>Available Examinations</h2>
          <p>Select an examination format that matches your learning goal.</p>
        </div>

        <span className="mock-exam-count">{exams.length} EXAM FORMATS</span>
      </div>

      {isLoadingExams && (
        <LoadingScreen
          title="Preparing your examinations..."
          message="Loading available mock exams and examination details."
        />
      )}

      {examLoadError && <div className="exam-error">{examLoadError}</div>}

      <div className="exam-grid">
        {[...defaultExams, ...exams].map((exam) => (
          <article
            className={`exam-card ${exam.color}`}
            key={exam._id || exam.id}
          >
            <div className="exam-card-top">
              <div className="exam-icon">{exam.icon}</div>
              <span className="exam-category">{exam.category}</span>
            </div>

            <h2>{exam.title}</h2>

            <p className="exam-description">
              {exam.description ||
                "Prepare and measure your Computer Science examination readiness."}
            </p>

            <div className="exam-details">
              <div>
                <span className="exam-detail-label">QUESTIONS</span>
                <strong>{exam.questions}</strong>
              </div>

              <div>
                <span className="exam-detail-label">DURATION</span>
                <strong>{exam.duration}</strong>
              </div>

              <div>
                <span className="exam-detail-label">LEVEL</span>
                <strong>{exam.difficulty}</strong>
              </div>
            </div>

            <div className="exam-features">
              {exam.features.map((feature) => (
                <div key={feature}>
                  <span>✓</span>
                  {feature}
                </div>
              ))}
            </div>

            <button
              className="start-exam-btn"
              onClick={() => setSelectedExam(exam)}
            >
              View Exam Details
              <span>→</span>
            </button>
          </article>
        ))}
      </div>

      {/* EXAM GUIDANCE */}
      <div className="mock-guidance">
        <div className="mock-guidance-icon">✦</div>

        <div>
          <strong>Before you begin</strong>
          <p>
            Find a quiet study environment, read each question carefully, and
            use your examination results to guide your next study session.
          </p>
        </div>
      </div>

      {/* EXAM DETAILS MODAL */}
      {selectedExam && (
        <div className="exam-modal-overlay" onClick={closeExamDetails}>
          <div
            className="exam-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="exam-modal-close"
              onClick={closeExamDetails}
              aria-label="Close exam details"
            >
              ×
            </button>

            <span className="mock-section-label">EXAM OVERVIEW</span>

            <h2>{selectedExam.title}</h2>

            <p>
              {selectedExam.description ||
                "An examination configured by the administrator."}
            </p>

            <div className="exam-modal-details">
              <div>
                <span>Questions</span>
                <strong>{selectedExam.questions}</strong>
              </div>

              <div>
                <span>Duration</span>
                <strong>{selectedExam.duration}</strong>
              </div>

              <div>
                <span>Level</span>
                <strong>{selectedExam.difficulty}</strong>
              </div>
            </div>

            <p className="exam-modal-note">
              This examination includes a timed environment, multiple-choice
              questions, automatic submission when time expires, and a
              performance report.
            </p>

            <button
              className="exam-modal-button"
              onClick={() => startExam(selectedExam)}
              disabled={isStartingExam}
            >
              {isStartingExam ? "Starting Exam..." : "Start Exam"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default MockExams;

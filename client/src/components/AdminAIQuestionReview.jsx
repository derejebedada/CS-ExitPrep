
import { useEffect, useMemo, useState } from "react";

import {
  getCurriculum,
  generateAIQuestions,
  getAIQuestionsForReview,
  approveAIQuestion,
  rejectAIQuestion,
} from "../services/api";

import "./AdminAIQuestionReview.css";

const initialForm = {
  themeId: "",
  subjectId: "",
  topicId: "",
  difficulty: "medium",
  count: 5,
  instructions: "",
};

function AdminAIQuestionReview() {
  // ========================================
  // 1. STATE MANAGEMENT
  // ========================================

  const [curriculum, setCurriculum] = useState([]);
  const [questions, setQuestions] = useState([]);

  const [formData, setFormData] = useState(initialForm);

  const [activeTab, setActiveTab] = useState("pending");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [actionLoading, setActionLoading] = useState("");

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [rejectionFeedback, setRejectionFeedback] = useState("");

  // ========================================
  // 2. CURRICULUM SELECTION
  // ========================================

  const selectedTheme = curriculum.find(
    (theme) => String(theme._id) === formData.themeId
  );

  const availableSubjects = selectedTheme?.subjects || [];

  const selectedSubject = availableSubjects.find(
    (subject) => String(subject._id) === formData.subjectId
  );

  const availableTopics = selectedSubject?.topics || [];

  // ========================================
  // 3. LOAD CURRICULUM
  // ========================================

  const loadCurriculum = async () => {
    try {
      const data = await getCurriculum();
      setCurriculum(data.curriculum || []);
    } catch (error) {
      setError(error.message);
    }
  };

  // ========================================
  // 4. LOAD AI QUESTIONS
  // ========================================

  const loadQuestions = async (
    status = activeTab,
    currentPage = page
  ) => {
    try {
      setLoading(true);
      setError("");

      const data = await getAIQuestionsForReview(
        status,
        currentPage,
        10
      );

      setQuestions(data.questions || []);
      setPagination(data.pagination || {
        total: 0,
        totalPages: 0,
      });
    } catch (error) {
      setError(error.message);
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCurriculum();
  }, []);

  useEffect(() => {
    loadQuestions(activeTab, page);
  }, [activeTab, page]);

  // ========================================
  // 5. FORM HANDLERS
  // ========================================

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleThemeChange = (event) => {
    setFormData((previous) => ({
      ...previous,
      themeId: event.target.value,
      subjectId: "",
      topicId: "",
    }));
  };

  const handleSubjectChange = (event) => {
    setFormData((previous) => ({
      ...previous,
      subjectId: event.target.value,
      topicId: "",
    }));
  };

  // ========================================
  // 6. GENERATE AI QUESTIONS
  // ========================================

  const handleGenerate = async (event) => {
    event.preventDefault();

    if (!formData.topicId) {
      setError("Please select a topic.");
      return;
    }

    try {
      setGenerating(true);
      setError("");
      setSuccessMessage("");

      const data = await generateAIQuestions({
        topicRef: formData.topicId,
        difficulty: formData.difficulty,
        count: Number(formData.count),
        instructions: formData.instructions.trim(),
      });

      setSuccessMessage(
        data.message || "AI questions generated successfully."
      );

      setFormData((previous) => ({
        ...previous,
        instructions: "",
      }));

      setActiveTab("pending");
      setPage(1);

      await loadQuestions("pending", 1);
    } catch (error) {
      setError(error.message);
    } finally {
      setGenerating(false);
    }
  };

  // ========================================
  // 7. APPROVE QUESTION
  // ========================================

  const handleApprove = async (questionId) => {
    const confirmed = window.confirm(
      "Approve and publish this question for students?"
    );

    if (!confirmed) return;

    try {
      setActionLoading(questionId);
      setError("");
      setSuccessMessage("");

      const data = await approveAIQuestion(questionId);

      setSelectedQuestion(null);

      setSuccessMessage(
        data.message || "Question approved successfully."
      );

      await loadQuestions(activeTab, page);
    } catch (error) {
      setError(error.message);
    } finally {
      setActionLoading("");
    }
  };

  // ========================================
  // 8. REJECT QUESTION
  // ========================================

  const handleReject = async (questionId) => {
    const confirmed = window.confirm(
      "Are you sure you want to reject this AI-generated question?"
    );

    if (!confirmed) return;

    try {
      setActionLoading(questionId);
      setError("");
      setSuccessMessage("");

      const data = await rejectAIQuestion(
        questionId,
        rejectionFeedback
      );

      setSelectedQuestion(null);
      setRejectionFeedback("");

      setSuccessMessage(
        data.message || "Question rejected successfully."
      );

      await loadQuestions(activeTab, page);
    } catch (error) {
      setError(error.message);
    } finally {
      setActionLoading("");
    }
  };

  // ========================================
  // 9. QUESTION STATISTICS
  // ========================================

  const questionStats = useMemo(() => {
    return {
      total: pagination.total,
      pending: activeTab === "pending" ? pagination.total : 0,
      approved: activeTab === "approved" ? pagination.total : 0,
      rejected: activeTab === "rejected" ? pagination.total : 0,
    };
  }, [pagination, activeTab]);

  // ========================================
  // 10. STATUS LABEL
  // ========================================

  const getStatusLabel = (status) => {
    const labels = {
      pending: "Pending Review",
      approved: "Approved",
      rejected: "Rejected",
    };

    return labels[status] || status;
  };

  // ========================================
  // 11. MAIN INTERFACE
  // ========================================

  return (
    <div className="admin-ai-review">

      {/* PAGE HEADER */}
      <div className="ai-review-heading">
        <div>
          <span className="ai-review-eyebrow">
            INTELLIGENT QUESTION GENERATION
          </span>

          <h2>AI Question Review</h2>

          <p>
            Generate, inspect, approve, and manage AI-generated
            Computer Science examination questions.
          </p>
        </div>

        <button
          type="button"
          className="ai-refresh-button"
          onClick={() => loadQuestions(activeTab, page)}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </div>

      {/* SUCCESS MESSAGE */}
      {successMessage && (
        <div className="ai-success-message">
          {successMessage}
        </div>
      )}

      {/* ERROR MESSAGE */}
      {error && (
        <div className="ai-error-message">
          {error}
        </div>
      )}

      {/* ================================== */}
      {/* QUESTION GENERATOR */}
      {/* ================================== */}

      <section className="ai-generator-card">

        <div className="ai-section-heading">
          <div>
            <span className="ai-section-icon">✦</span>
            <h3>Generate Questions with AI</h3>
          </div>

          <span className="ai-beta-label">GEMINI AI</span>
        </div>

        <p className="ai-generator-description">
          Choose a curriculum topic and let AI generate
          examination-style multiple-choice questions.
        </p>

        <form onSubmit={handleGenerate}>

          <div className="ai-generator-grid">

            {/* THEME */}
            <div className="ai-form-group">
              <label htmlFor="ai-theme">Theme</label>

              <select
                id="ai-theme"
                value={formData.themeId}
                onChange={handleThemeChange}
                required
              >
                <option value="">Select Theme</option>

                {curriculum.map((theme) => (
                  <option key={theme._id} value={theme._id}>
                    {theme.name}
                  </option>
                ))}
              </select>
            </div>

            {/* SUBJECT */}
            <div className="ai-form-group">
              <label htmlFor="ai-subject">Subject</label>

              <select
                id="ai-subject"
                value={formData.subjectId}
                onChange={handleSubjectChange}
                disabled={!formData.themeId}
                required
              >
                <option value="">Select Subject</option>

                {availableSubjects.map((subject) => (
                  <option key={subject._id} value={subject._id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </div>

            {/* TOPIC */}
            <div className="ai-form-group">
              <label htmlFor="ai-topic">Topic</label>

              <select
                id="ai-topic"
                value={formData.topicId}
                onChange={handleInputChange}
                name="topicId"
                disabled={!formData.subjectId}
                required
              >
                <option value="">Select Topic</option>

                {availableTopics.map((topic) => (
                  <option key={topic._id} value={topic._id}>
                    {topic.title}
                  </option>
                ))}
              </select>
            </div>

            {/* DIFFICULTY */}
            <div className="ai-form-group">
              <label htmlFor="ai-difficulty">Difficulty</label>

              <select
                id="ai-difficulty"
                name="difficulty"
                value={formData.difficulty}
                onChange={handleInputChange}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            {/* QUESTION COUNT */}
            <div className="ai-form-group">
              <label htmlFor="ai-count">Number of Questions</label>

              <select
                id="ai-count"
                name="count"
                value={formData.count}
                onChange={handleInputChange}
              >
                {[1, 2, 3, 5, 8, 10].map((number) => (
                  <option key={number} value={number}>
                    {number} Questions
                  </option>
                ))}
              </select>
            </div>

          </div>

          {/* ADDITIONAL INSTRUCTIONS */}
          <div className="ai-form-group ai-instructions-group">
            <label htmlFor="ai-instructions">
              Additional Instructions (Optional)
            </label>

            <textarea
              id="ai-instructions"
              name="instructions"
              value={formData.instructions}
              onChange={handleInputChange}
              placeholder="Example: Focus on practical examples, algorithm analysis, and real-world applications..."
              rows="3"
              maxLength="1000"
            />

            <small>
              Maximum 1000 characters.
            </small>
          </div>

          {/* GENERATE BUTTON */}
          <div className="ai-generate-actions">
            <button
              type="submit"
              className="ai-generate-button"
              disabled={generating || curriculum.length === 0}
            >
              {generating
                ? "Generating Questions..."
                : "✦ Generate AI Questions"}
            </button>

            <span>
              Generated questions enter the pending review queue.
            </span>
          </div>

        </form>
      </section>

      {/* ================================== */}
      {/* REVIEW STATISTICS */}
      {/* ================================== */}

      <div className="ai-review-stats">

        <div className="ai-review-stat-card">
          <span>Questions in This View</span>
          <h3>{questionStats.total}</h3>
        </div>

        <div className="ai-review-stat-card">
          <span>Current Status</span>
          <h3>{getStatusLabel(activeTab)}</h3>
        </div>

        <div className="ai-review-stat-card">
          <span>Current Page</span>
          <h3>
            {page} / {Math.max(pagination.totalPages, 1)}
          </h3>
        </div>

      </div>

      {/* ================================== */}
      {/* REVIEW TABS */}
      {/* ================================== */}

      <div className="ai-review-toolbar">

        <div className="ai-review-tabs">

          {["pending", "approved", "rejected"].map((status) => (
            <button
              type="button"
              key={status}
              className={
                activeTab === status ? "active" : ""
              }
              onClick={() => {
                setActiveTab(status);
                setPage(1);
                setSelectedQuestion(null);
                setError("");
                setSuccessMessage("");
              }}
            >
              {getStatusLabel(status)}
            </button>
          ))}

        </div>

        <span className="ai-question-count">
          {pagination.total} questions
        </span>

      </div>

      {/* ================================== */}
      {/* QUESTION LIST */}
      {/* ================================== */}

      <section className="ai-review-list">

        {loading ? (
          <div className="ai-empty-state">
            Loading AI questions...
          </div>
        ) : questions.length === 0 ? (
          <div className="ai-empty-state">
            <span>🤖</span>

            <h3>No {activeTab} questions</h3>

            <p>
              {activeTab === "pending"
                ? "Generate questions above to start your review queue."
                : `There are currently no ${activeTab} AI questions.`}
            </p>
          </div>
        ) : (
          questions.map((question, index) => (

            <article
              className="ai-question-card"
              key={question._id}
            >

              {/* QUESTION HEADER */}
              <div className="ai-question-header">

                <div>
                  <span className="ai-question-number">
                    Question {(page - 1) * 10 + index + 1}
                  </span>

                  <span
                    className={`ai-question-status status-${question.reviewStatus}`}
                  >
                    {getStatusLabel(question.reviewStatus)}
                  </span>
                </div>

                <span className="ai-question-difficulty">
                  {question.difficulty}
                </span>

              </div>

              {/* CURRICULUM INFORMATION */}
              <div className="ai-question-meta">
                <span>
                  {question.themeRef?.name || "Theme"}
                </span>

                <span>
                  {question.subjectRef?.name || question.subject}
                </span>

                <span>
                  {question.topicRef?.title || question.topic}
                </span>
              </div>

              {/* QUESTION TEXT */}
              <h3>{question.questionText}</h3>

              {/* OPTIONS */}
              <div className="ai-question-options">

                {question.options?.map((option, optionIndex) => (
                  <div
                    key={optionIndex}
                    className={
                      question.reviewStatus === "approved" &&
                      optionIndex === question.correctAnswer
                        ? "ai-question-option correct"
                        : "ai-question-option"
                    }
                  >
                    <span>
                      {String.fromCharCode(65 + optionIndex)}
                    </span>

                    <p>{option}</p>

                    {question.reviewStatus === "approved" &&
                      optionIndex === question.correctAnswer && (
                        <small>Correct Answer</small>
                      )}
                  </div>
                ))}

              </div>

              {/* EXPLANATION */}
              <div className="ai-question-explanation">
                <strong>Explanation</strong>
                <p>
                  {question.explanation || "No explanation provided."}
                </p>
              </div>

              {/* REVIEW FEEDBACK */}
              {question.reviewStatus === "rejected" &&
                question.reviewFeedback && (
                  <div className="ai-rejection-feedback">
                    <strong>Rejection Feedback</strong>
                    <p>{question.reviewFeedback}</p>
                  </div>
                )}

              {/* QUESTION FOOTER */}
              <div className="ai-question-footer">

                <span>
                  Created{" "}
                  {question.createdAt
                    ? new Date(question.createdAt).toLocaleDateString()
                    : "—"}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedQuestion(question);
                    setRejectionFeedback("");
                  }}
                >
                  View Details
                </button>

              </div>

              {/* REVIEW ACTIONS */}
              {question.reviewStatus === "pending" && (
                <div className="ai-question-actions">

                  <button
                    type="button"
                    className="ai-approve-button"
                    onClick={() => handleApprove(question._id)}
                    disabled={Boolean(actionLoading)}
                  >
                    {actionLoading === question._id
                      ? "Processing..."
                      : "✓ Approve & Publish"}
                  </button>

                  <button
                    type="button"
                    className="ai-reject-button"
                    onClick={() => {
                      setSelectedQuestion(question);
                      setRejectionFeedback("");
                    }}
                    disabled={Boolean(actionLoading)}
                  >
                    Reject Question
                  </button>

                </div>
              )}

            </article>

          ))
        )}

      </section>

      {/* ================================== */}
      {/* PAGINATION */}
      {/* ================================== */}

      {pagination.totalPages > 1 && (
        <div className="ai-pagination">

          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((previous) => previous - 1)}
          >
            ← Previous
          </button>

          <span>
            Page {page} of {pagination.totalPages}
          </span>

          <button
            type="button"
            disabled={page >= pagination.totalPages || loading}
            onClick={() => setPage((previous) => previous + 1)}
          >
            Next →
          </button>

        </div>
      )}

      {/* ================================== */}
      {/* QUESTION DETAILS / REJECTION MODAL */}
      {/* ================================== */}

      {selectedQuestion && (
        <div
          className="ai-modal-overlay"
          onClick={() => setSelectedQuestion(null)}
        >

          <div
            className="ai-question-modal"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="ai-modal-header">
              <div>
                <h3>Review Question</h3>
                <p>Inspect the question before taking action.</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedQuestion(null)}
              >
                ×
              </button>
            </div>

            <div className="ai-modal-body">

              <h4>{selectedQuestion.questionText}</h4>

              {selectedQuestion.options?.map((option, index) => (
                <div
                  key={index}
                  className={
                    index === selectedQuestion.correctAnswer
                      ? "ai-modal-option correct"
                      : "ai-modal-option"
                  }
                >
                  <strong>
                    {String.fromCharCode(65 + index)}.
                  </strong>

                  {option}

                  {index === selectedQuestion.correctAnswer && (
                    <span>Correct Answer</span>
                  )}
                </div>
              ))}

              <div className="ai-modal-explanation">
                <strong>Explanation</strong>
                <p>{selectedQuestion.explanation}</p>
              </div>

              <div className="ai-form-group">
                <label htmlFor="rejection-feedback">
                  Rejection Feedback (Optional)
                </label>

                <textarea
                  id="rejection-feedback"
                  value={rejectionFeedback}
                  onChange={(event) =>
                    setRejectionFeedback(event.target.value)
                  }
                  placeholder="Explain what should be corrected..."
                  rows="3"
                  maxLength="1000"
                  disabled={selectedQuestion.reviewStatus !== "pending"}
                />
              </div>

            </div>

            <div className="ai-modal-actions">

              <button
                type="button"
                onClick={() => setSelectedQuestion(null)}
              >
                Close
              </button>

              {selectedQuestion.reviewStatus === "pending" && (
                <>
                  <button
                    type="button"
                    className="ai-reject-button"
                    onClick={() =>
                      handleReject(selectedQuestion._id)
                    }
                    disabled={Boolean(actionLoading)}
                  >
                    Reject
                  </button>

                  <button
                    type="button"
                    className="ai-approve-button"
                    onClick={() =>
                      handleApprove(selectedQuestion._id)
                    }
                    disabled={Boolean(actionLoading)}
                  >
                    Approve & Publish
                  </button>
                </>
              )}

            </div>

          </div>

        </div>
      )}

    </div>
  );
}

export default AdminAIQuestionReview;

import { useEffect, useState, useRef } from "react";
import LoadingScreen from "./LoadingScreen";

import {
  getCurriculum,
  getAllQuestions,
  createQuestion,
  updateQuestion,
  publishQuestion,
  archiveQuestion,
  restoreQuestion,
  bulkPublishQuestions,
  bulkArchiveQuestions,
  bulkRestoreQuestions,
  permanentlyDeleteQuestion,
  bulkPermanentlyDeleteQuestions,
} from "../services/api";

import "./AdminQuestions.css";

function AdminQuestions() {
  // ==========================================
  // 1. STATE MANAGEMENT
  // ==========================================

  const [questions, setQuestions] = useState([]);
  const [curriculum, setCurriculum] = useState([]);
  const questionFormRef = useRef(null);
  // Bulk question selection
  const [selectedQuestionIds, setSelectedQuestionIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Question action loading
  const [actionLoading, setActionLoading] = useState("");

  // Search and filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Curriculum filters
  const [themeFilter, setThemeFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [topicFilter, setTopicFilter] = useState("all");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const questionsPerPage = 10;
  // Reset pagination whenever search or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, themeFilter, subjectFilter, topicFilter]);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  // Selected question
  const [selectedQuestion, setSelectedQuestion] = useState(null);

  // Editing state
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  // Initial form data
  const initialFormData = {
    questionText: "",
    options: ["", "", "", ""],
    correctAnswer: 0,
    explanation: "",

    // Curriculum selections
    themeRef: "",
    subjectRef: "",
    topicRef: "",

    // Curriculum names
    subject: "",
    topic: "",

    difficulty: "medium",
  };

  const [formData, setFormData] = useState(initialFormData);
  // Selected curriculum data
  const selectedTheme = curriculum.find(
    (theme) => String(theme._id) === formData.themeRef,
  );

  const availableSubjects = selectedTheme?.subjects || [];

  const selectedSubject = availableSubjects.find(
    (subject) => String(subject._id) === formData.subjectRef,
  );

  const availableTopics = selectedSubject?.topics || [];

  // ==========================================
  // 2. LOAD QUESTIONS
  // ==========================================
  // Load official curriculum
  const loadCurriculum = async () => {
    try {
      const data = await getCurriculum();

      setCurriculum(data.curriculum || []);
    } catch (error) {
      setError(error.message);
    }
  };

  const loadQuestions = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAllQuestions();

      setQuestions(data.questions || []);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, []);

  useEffect(() => {
    loadCurriculum();
  }, []);

  // ==========================================
  // 3. FORM INPUT HANDLERS
  // ==========================================

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };
  // Handle Theme selection
  const handleThemeChange = (event) => {
    const themeId = event.target.value;

    setFormData((previous) => ({
      ...previous,
      themeRef: themeId,
      subjectRef: "",
      topicRef: "",
      subject: "",
      topic: "",
    }));
  };

  // Handle Subject selection
  const handleSubjectChange = (event) => {
    const subjectId = event.target.value;

    const subject = availableSubjects.find(
      (item) => String(item._id) === subjectId,
    );

    setFormData((previous) => ({
      ...previous,
      subjectRef: subjectId,
      topicRef: "",
      subject: subject?.name || "",
      topic: "",
    }));
  };

  // Handle Topic selection
  const handleTopicChange = (event) => {
    const topicId = event.target.value;

    const topic = availableTopics.find((item) => String(item._id) === topicId);

    setFormData((previous) => ({
      ...previous,
      topicRef: topicId,
      topic: topic?.title || "",
    }));
  };

  const handleOptionChange = (index, value) => {
    setFormData((previous) => {
      const updatedOptions = [...previous.options];

      updatedOptions[index] = value;

      return {
        ...previous,
        options: updatedOptions,
      };
    });
  };

  // Reset form
  const resetForm = () => {
    setFormData({ ...initialFormData });
    setShowForm(false);
    setIsEditing(false);
    setEditingQuestionId(null);
  };

  // ==========================================
  // 4. CREATE OR UPDATE QUESTION
  // ==========================================

  const handleCreateQuestion = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      const wasEditing = isEditing;

      const questionData = {
        ...formData,

        themeRef: formData.themeRef,
        subjectRef: formData.subjectRef,
        topicRef: formData.topicRef,

        subject: selectedSubject?.name || "",
        topic:
          availableTopics.find((item) => String(item._id) === formData.topicRef)
            ?.title || "",

        correctAnswer: Number(formData.correctAnswer),
      };

      let data;

      if (wasEditing && editingQuestionId) {
        data = await updateQuestion(editingQuestionId, questionData);
      } else {
        data = await createQuestion(questionData);
      }

      resetForm();

      await loadQuestions();

      setSuccessMessage(
        data.message ||
          (wasEditing
            ? "Question updated successfully!"
            : "Question created successfully!"),
      );
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // 5. EDIT QUESTION
  // ==========================================

  const handleEditQuestion = (question) => {
    setEditingQuestionId(question._id);
    setIsEditing(true);

    setFormData({
      questionText: question.questionText || "",
      options: question.options || ["", "", "", ""],
      correctAnswer: question.correctAnswer ?? 0,
      explanation: question.explanation || "",

      // Curriculum references
      themeRef: String(question.themeRef?._id || question.themeRef || ""),
      subjectRef: String(question.subjectRef?._id || question.subjectRef || ""),
      topicRef: String(question.topicRef?._id || question.topicRef || ""),

      // Curriculum names
      subject: question.subject || "",
      topic: question.topic || "",

      difficulty: question.difficulty || "medium",
    });

    setSelectedQuestion(null);
    setShowForm(true);
    setTimeout(() => {
      questionFormRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);

    setError("");
    setSuccessMessage("");
  };

  // ==========================================
  // 6. PUBLISH QUESTION
  // ==========================================

  const handlePublishQuestion = async (questionId) => {
    try {
      setActionLoading(questionId);
      setError("");
      setSuccessMessage("");

      const data = await publishQuestion(questionId);

      setSelectedQuestion(null);

      await loadQuestions();

      setSuccessMessage(data.message || "Question published successfully.");
    } catch (error) {
      setError(error.message);
    } finally {
      setActionLoading("");
    }
  };

  // ==========================================
  // 7. ARCHIVE QUESTION
  // ==========================================

  const handleArchiveQuestion = async (questionId) => {
    const confirmed = window.confirm(
      "Are you sure you want to archive this question? It will no longer appear in student practice.",
    );

    if (!confirmed) return;

    try {
      setActionLoading(questionId);
      setError("");
      setSuccessMessage("");

      const data = await archiveQuestion(questionId);

      setSelectedQuestion(null);

      await loadQuestions();

      setSuccessMessage(data.message || "Question archived successfully.");
    } catch (error) {
      setError(error.message);
    } finally {
      setActionLoading("");
    }
  };

  // ==========================================
  // 8. RESTORE QUESTION
  // ==========================================

  const handleRestoreQuestion = async (questionId) => {
    try {
      setActionLoading(questionId);
      setError("");
      setSuccessMessage("");

      const data = await restoreQuestion(questionId);

      setSelectedQuestion(null);

      await loadQuestions();

      setSuccessMessage(data.message || "Question restored successfully.");
    } catch (error) {
      setError(error.message);
    } finally {
      setActionLoading("");
    }
  };
  // Permanently delete an archived question
  const handlePermanentDeleteQuestion = async (questionId) => {
    const confirmed = window.confirm(
      "Are you sure you want to PERMANENTLY delete this question? This action cannot be undone.",
    );

    if (!confirmed) return;

    try {
      setActionLoading(questionId);
      setError("");
      setSuccessMessage("");

      const data = await permanentlyDeleteQuestion(questionId);

      setSuccessMessage(
        data.message || "Question permanently deleted successfully.",
      );

      setSelectedQuestionIds((previous) =>
        previous.filter((id) => id !== questionId),
      );

      setSelectedQuestion(null);

      await loadQuestions();
    } catch (error) {
      setError(error.message);
    } finally {
      setActionLoading("");
    }
  };
  // ==========================================
  // BULK QUESTION ACTIONS
  // ==========================================

  // Bulk publish selected questions
  const handleBulkPublish = async () => {
    if (selectedQuestionIds.length === 0) {
      setError("Please select at least one question.");
      return;
    }

    const confirmed = window.confirm(
      `Publish ${selectedQuestionIds.length} selected questions?`,
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);
      setError("");
      setSuccessMessage("");

      const data = await bulkPublishQuestions(selectedQuestionIds);

      setSuccessMessage(
        `${data.modifiedCount} question(s) published successfully.`,
      );

      setSelectedQuestionIds([]);

      await loadQuestions();
    } catch (error) {
      setError(error.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Bulk archive selected questions
  const handleBulkArchive = async () => {
    if (selectedQuestionIds.length === 0) {
      setError("Please select at least one question.");
      return;
    }

    const confirmed = window.confirm(
      `Archive ${selectedQuestionIds.length} selected questions?`,
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);
      setError("");
      setSuccessMessage("");

      const data = await bulkArchiveQuestions(selectedQuestionIds);

      setSuccessMessage(
        `${data.modifiedCount} question(s) archived successfully.`,
      );

      setSelectedQuestionIds([]);

      await loadQuestions();
    } catch (error) {
      setError(error.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Bulk restore selected archived questions
  const handleBulkRestore = async () => {
    if (selectedQuestionIds.length === 0) {
      setError("Please select at least one question.");
      return;
    }

    const confirmed = window.confirm(
      `Restore ${selectedQuestionIds.length} selected questions?`,
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);
      setError("");
      setSuccessMessage("");

      const data = await bulkRestoreQuestions(selectedQuestionIds);

      setSuccessMessage(
        `${data.modifiedCount} question(s) restored successfully.`,
      );

      setSelectedQuestionIds([]);

      await loadQuestions();
    } catch (error) {
      setError(error.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleBulkPermanentDelete = async () => {
    // Select only archived questions from the selected IDs
    const archivedQuestionIds = questions
      .filter(
        (question) =>
          selectedQuestionIds.includes(question._id) &&
          question.status === "archived",
      )
      .map((question) => question._id);

    if (archivedQuestionIds.length === 0) {
      setError("Please select at least one archived question.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to PERMANENTLY delete ${archivedQuestionIds.length} archived question(s)? Questions with student attempts will be protected. This action cannot be undone.`,
    );

    if (!confirmed) return;

    try {
      setActionLoading("bulk-permanent");
      setError("");
      setSuccessMessage("");

      const data = await bulkPermanentlyDeleteQuestions(archivedQuestionIds);

      setSuccessMessage(data.message || "Bulk permanent deletion completed.");

      setSelectedQuestionIds([]);

      await loadQuestions();
    } catch (error) {
      setError(error.message);
    } finally {
      setActionLoading("");
    }
  };

  // ==========================================
  // BULK QUESTION SELECTION
  // ==========================================

  // Select or deselect one question
  const handleSelectQuestion = (questionId) => {
    setSelectedQuestionIds((previous) =>
      previous.includes(questionId)
        ? previous.filter((id) => id !== questionId)
        : [...previous, questionId],
    );
  };

  // Select or deselect all questions on the current page
  const handleSelectAllQuestions = (checked) => {
    const currentPageIds = paginatedQuestions.map((question) => question._id);

    setSelectedQuestionIds((previous) => {
      if (checked) {
        return [...new Set([...previous, ...currentPageIds])];
      }

      return previous.filter((id) => !currentPageIds.includes(id));
    });
  };

  // Select all questions matching current filters
  const handleSelectAllFilteredQuestions = () => {
    const filteredIds = filteredQuestions.map((question) => question._id);

    setSelectedQuestionIds((previous) => [
      ...new Set([...previous, ...filteredIds]),
    ]);
  };

  // Deselect all questions matching current filters
  const handleDeselectFilteredQuestions = () => {
    const filteredIds = filteredQuestions.map((question) => question._id);

    setSelectedQuestionIds((previous) =>
      previous.filter((id) => !filteredIds.includes(id)),
    );
  };

  // ==========================================
  // 9. QUESTION STATUS BADGES
  // ==========================================

  const getStatusBadge = (status) => {
    const statusClasses = {
      draft: "status-draft",
      pending_review: "status-pending",
      published: "status-published",
      archived: "status-archived",
    };

    const statusLabels = {
      draft: "Draft",
      pending_review: "Pending Review",
      published: "Published",
      archived: "Archived",
    };

    return (
      <span className={`question-status-badge ${statusClasses[status] || ""}`}>
        {statusLabels[status] || status || "Unknown"}
      </span>
    );
  };

  // ==========================================
  // 10. SEARCH AND FILTER
  // ==========================================
  // Get subjects available for the selected theme
  const filterAvailableSubjects =
    themeFilter === "all"
      ? curriculum.flatMap((theme) => theme.subjects || [])
      : curriculum.find((theme) => String(theme._id) === themeFilter)
          ?.subjects || [];

  // Get topics available for the selected subject
  const filterAvailableTopics =
    subjectFilter === "all"
      ? filterAvailableSubjects.flatMap((subject) => subject.topics || [])
      : filterAvailableSubjects.find(
          (subject) => String(subject._id) === subjectFilter,
        )?.topics || [];

  // Find the selected curriculum items
  const selectedFilterTheme = curriculum.find(
    (theme) => String(theme._id) === themeFilter,
  );

  const selectedFilterSubject = filterAvailableSubjects.find(
    (subject) => String(subject._id) === subjectFilter,
  );

  const selectedFilterTopic = filterAvailableTopics.find(
    (topic) => String(topic._id) === topicFilter,
  );

  // Filter questions
  const filteredQuestions = questions.filter((question) => {
    const questionText = (question.questionText || "").toLowerCase();
    const subject = (question.subject || "").toLowerCase();
    const topic = (question.topic || "").toLowerCase();
    const searchValue = search.trim().toLowerCase();

    const matchesSearch =
      questionText.includes(searchValue) ||
      subject.includes(searchValue) ||
      topic.includes(searchValue);

    const matchesStatus =
      statusFilter === "all" || question.status === statusFilter;

    // Read curriculum IDs safely
    const questionThemeId = String(
      question.themeRef?._id || question.themeRef || "",
    );

    const questionSubjectId = String(
      question.subjectRef?._id || question.subjectRef || "",
    );

    const questionTopicId = String(
      question.topicRef?._id || question.topicRef || "",
    );

    // Match selected curriculum filters
    const matchesTheme =
      themeFilter === "all" ||
      questionThemeId === themeFilter ||
      question.theme === selectedFilterTheme?.name;

    const matchesSubject =
      subjectFilter === "all" ||
      questionSubjectId === subjectFilter ||
      question.subject === selectedFilterSubject?.name;

    const matchesTopic =
      topicFilter === "all" ||
      questionTopicId === topicFilter ||
      question.topic === selectedFilterTopic?.title;

    return (
      matchesSearch &&
      matchesStatus &&
      matchesTheme &&
      matchesSubject &&
      matchesTopic
    );
  });

  const questionStats = {
    total: questions.length,

    draft: questions.filter((question) => question.status === "draft").length,

    pending: questions.filter(
      (question) => question.status === "pending_review",
    ).length,

    published: questions.filter((question) => question.status === "published")
      .length,

    archived: questions.filter((question) => question.status === "archived")
      .length,
  };

  // ==========================================
  // PAGINATION CALCULATIONS
  // ==========================================

  const totalPages = Math.ceil(filteredQuestions.length / questionsPerPage);

  const startIndex = (currentPage - 1) * questionsPerPage;

  const paginatedQuestions = filteredQuestions.slice(
    startIndex,
    startIndex + questionsPerPage,
  );

  // ==========================================
  // 11. LOADING SCREEN
  // ==========================================

  if (loading && questions.length === 0) {
    return (
      <LoadingScreen
        title="Loading question management..."
        message="Retrieving questions from your question bank."
      />
    );
  }

  // ==========================================
  // 12. MAIN USER INTERFACE
  // ==========================================

  return (
    <div className="admin-questions">
      {/* PAGE HEADER */}
      <div className="admin-questions-heading">
        <div>
          <h2>Question Management</h2>
          <p>Manage the CS ExitPrep question bank.</p>
        </div>

        <div className="question-header-actions">
          <button type="button" onClick={loadQuestions} disabled={loading}>
            Refresh Questions
          </button>

          <button
            type="button"
            onClick={() => {
              if (showForm) {
                resetForm();
              } else {
                resetForm();
                setShowForm(true);
              }

              setError("");
              setSuccessMessage("");
            }}
          >
            {showForm ? "Cancel" : "+ Create Question"}
          </button>
        </div>
      </div>
      {/* QUESTION STATISTICS */}
      <div className="question-stats-grid">
        <div className="question-stat-card">
          <span>Total Questions</span>
          <h3>{questionStats.total}</h3>
        </div>

        <div className="question-stat-card">
          <span>Draft</span>
          <h3>{questionStats.draft}</h3>
        </div>

        <div className="question-stat-card">
          <span>Pending Review</span>
          <h3>{questionStats.pending}</h3>
        </div>

        <div className="question-stat-card">
          <span>Published</span>
          <h3>{questionStats.published}</h3>
        </div>

        <div className="question-stat-card">
          <span>Archived</span>
          <h3>{questionStats.archived}</h3>
        </div>
      </div>

      {/* SUCCESS MESSAGE */}
      {successMessage && (
        <div className="question-success-message">{successMessage}</div>
      )}

      {/* ERROR MESSAGE */}
      {error && <div className="admin-error">{error}</div>}

      {/* ================================== */}
      {/* CREATE / EDIT QUESTION FORM */}
      {/* ================================== */}

      {showForm && (
        <form
          ref={questionFormRef}
          className="question-create-form"
          onSubmit={handleCreateQuestion}
        >
          <div className="question-form-heading">
            <div>
              <h3>{isEditing ? "Edit Question" : "Create New Question"}</h3>

              <p>Add a question to the CS ExitPrep question bank.</p>
            </div>
          </div>

          {/* QUESTION TEXT */}
          <div className="question-form-group">
            <label>Question Text</label>

            <textarea
              name="questionText"
              value={formData.questionText}
              onChange={handleInputChange}
              placeholder="Enter your question..."
              rows="4"
              minLength="10"
              maxLength="2000"
              required
            />
          </div>

          {/* ANSWER OPTIONS */}
          <div className="question-form-group">
            <label>Answer Options</label>

            <div className="question-options-grid">
              {formData.options.map((option, index) => (
                <div className="question-option-field" key={index}>
                  <span>Option {String.fromCharCode(65 + index)}</span>

                  <input
                    type="text"
                    value={option}
                    onChange={(event) =>
                      handleOptionChange(index, event.target.value)
                    }
                    placeholder={`Enter option ${String.fromCharCode(65 + index)}`}
                    maxLength="500"
                    required
                  />
                </div>
              ))}
            </div>
          </div>

          {/* CORRECT ANSWER */}
          <div className="question-form-group">
            <label>Correct Answer</label>

            <select
              name="correctAnswer"
              value={formData.correctAnswer}
              onChange={handleInputChange}
              required
            >
              <option value={0}>Option A</option>
              <option value={1}>Option B</option>
              <option value={2}>Option C</option>
              <option value={3}>Option D</option>
            </select>
          </div>

          {/* SUBJECT AND TOPIC */}
          {/* THEME, SUBJECT AND TOPIC */}
          <div className="question-form-row">
            {/* Theme Dropdown */}
            <div className="question-form-group">
              <label>Theme</label>

              <select
                name="themeRef"
                value={formData.themeRef}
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

            {/* Subject Dropdown */}
            <div className="question-form-group">
              <label>Subject</label>

              <select
                name="subjectRef"
                value={formData.subjectRef}
                onChange={handleSubjectChange}
                disabled={!formData.themeRef}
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

            {/* Topic Dropdown */}
            <div className="question-form-group">
              <label>Topic</label>

              <select
                name="topicRef"
                value={formData.topicRef}
                onChange={handleTopicChange}
                disabled={!formData.subjectRef}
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
          </div>

          {/* DIFFICULTY */}
          <div className="question-form-group">
            <label>Difficulty Level</label>

            <select
              name="difficulty"
              value={formData.difficulty}
              onChange={handleInputChange}
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          {/* EXPLANATION */}
          <div className="question-form-group">
            <label>Answer Explanation</label>

            <textarea
              name="explanation"
              value={formData.explanation}
              onChange={handleInputChange}
              placeholder="Explain why this answer is correct..."
              rows="4"
            />
          </div>

          {/* FORM ACTIONS */}
          <div className="question-form-actions">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setError("");
              }}
              disabled={saving}
            >
              Cancel
            </button>

            <button type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Save Question"}
            </button>
          </div>
        </form>
      )}
      {/* BULK SELECTION TOOLBAR */}
      {selectedQuestionIds.length > 0 && (
        <div className="bulk-selection-toolbar">
          <div>
            <strong>{selectedQuestionIds.length}</strong>
            <span> questions selected</span>
            <span> | </span>
            <strong>{filteredQuestions.length}</strong>
            <span> questions match current filters</span>
          </div>
          <button
            type="button"
            onClick={handleBulkPublish}
            disabled={actionLoading}
          >
            {actionLoading ? "Processing..." : "Publish Selected"}
          </button>

          <button
            type="button"
            onClick={handleBulkArchive}
            disabled={actionLoading}
          >
            {actionLoading ? "Processing..." : "Archive Selected"}
          </button>

          <button
            type="button"
            onClick={handleBulkRestore}
            disabled={actionLoading}
          >
            {actionLoading ? "Processing..." : "Restore Selected"}
          </button>
          <button
            type="button"
            onClick={handleBulkPermanentDelete}
            disabled={Boolean(actionLoading)}
          >
            {actionLoading === "bulk-permanent"
              ? "Deleting..."
              : "Permanently Delete Selected"}
          </button>

          <button type="button" onClick={() => setSelectedQuestionIds([])}>
            Clear Selection
          </button>
        </div>
      )}

      {/* ================================== */}
      {/* SEARCH AND FILTER */}
      {/* ================================== */}

      <div className="question-toolbar">
        {/* Search questions */}
        <input
          type="text"
          placeholder="Search questions, subjects, or topics..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        {/* Filter by theme */}
        <select
          value={themeFilter}
          onChange={(event) => {
            setThemeFilter(event.target.value);
            setSubjectFilter("all");
            setTopicFilter("all");
          }}
        >
          <option value="all">All Themes</option>

          {curriculum.map((theme) => (
            <option key={theme._id} value={String(theme._id)}>
              {theme.name}
            </option>
          ))}
        </select>

        {/* Filter by subject */}
        <select
          value={subjectFilter}
          onChange={(event) => {
            setSubjectFilter(event.target.value);
            setTopicFilter("all");
          }}
        >
          <option value="all">All Subjects</option>

          {filterAvailableSubjects.map((subject) => (
            <option key={subject._id} value={String(subject._id)}>
              {subject.name}
            </option>
          ))}
        </select>

        {/* Filter by topic */}
        <select
          value={topicFilter}
          onChange={(event) => setTopicFilter(event.target.value)}
          disabled={subjectFilter === "all"}
        >
          <option value="all">All Topics</option>

          {filterAvailableTopics.map((topic) => (
            <option key={topic._id} value={String(topic._id)}>
              {topic.title}
            </option>
          ))}
        </select>

        {/* Filter by status */}
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="all">All Questions</option>
          <option value="draft">Draft</option>
          <option value="pending_review">Pending Review</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </div>
      {/* Clear all filters */}
      <div className="question-filter-actions">
        <button
          type="button"
          onClick={() => {
            setSearch("");
            setThemeFilter("all");
            setSubjectFilter("all");
            setTopicFilter("all");
            setStatusFilter("all");
          }}
        >
          Clear All Filters
        </button>

        <button
          type="button"
          onClick={handleSelectAllFilteredQuestions}
          disabled={filteredQuestions.length === 0}
        >
          Select All Filtered ({filteredQuestions.length})
        </button>

        <button
          type="button"
          onClick={handleDeselectFilteredQuestions}
          disabled={filteredQuestions.length === 0}
        >
          Deselect Filtered
        </button>
      </div>
      {/* ================================== */}
      {/* QUESTIONS TABLE */}
      {/* ================================== */}

      <div className="question-table-wrapper">
        <table className="question-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  checked={
                    paginatedQuestions.length > 0 &&
                    paginatedQuestions.every((question) =>
                      selectedQuestionIds.includes(question._id),
                    )
                  }
                  onChange={(event) =>
                    handleSelectAllQuestions(event.target.checked)
                  }
                />
              </th>

              <th>Question</th>
              <th>Subject</th>
              <th>Topic</th>
              <th>Difficulty</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {paginatedQuestions.length > 0 ? (
              paginatedQuestions.map((question) => (
                <tr key={question._id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedQuestionIds.includes(question._id)}
                      onChange={() => handleSelectQuestion(question._id)}
                    />
                  </td>

                  <td>{question.questionText}</td>

                  <td>{question.subject}</td>

                  <td>{question.topic}</td>

                  <td>
                    <span className={`difficulty-${question.difficulty}`}>
                      {question.difficulty}
                    </span>
                  </td>

                  {/* PROFESSIONAL STATUS BADGE */}
                  <td>{getStatusBadge(question.status)}</td>

                  <td>
                    <div className="question-row-actions">
                      <button
                        type="button"
                        onClick={() => setSelectedQuestion(question)}
                      >
                        View
                      </button>

                      <button
                        type="button"
                        onClick={() => handleEditQuestion(question)}
                        disabled={actionLoading === question._id}
                      >
                        Edit
                      </button>
                      {question.status === "archived" && (
                        <button
                          type="button"
                          onClick={() =>
                            handlePermanentDeleteQuestion(question._id)
                          }
                          disabled={actionLoading === question._id}
                        >
                          {actionLoading === question._id
                            ? "Deleting..."
                            : "Permanently Delete"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7">No questions found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* RESULTS COUNT */}
      {/* RESULTS COUNT */}
      <p className="question-results">
        Showing {filteredQuestions.length === 0 ? 0 : startIndex + 1} to{" "}
        {Math.min(startIndex + questionsPerPage, filteredQuestions.length)} of{" "}
        {filteredQuestions.length} filtered questions
      </p>

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="question-pagination">
          <button
            type="button"
            onClick={() => setCurrentPage((page) => page - 1)}
            disabled={currentPage === 1}
          >
            Previous
          </button>

          <span>
            Page {currentPage} of {totalPages}
          </span>

          <button
            type="button"
            onClick={() => setCurrentPage((page) => page + 1)}
            disabled={currentPage === totalPages}
          >
            Next
          </button>
        </div>
      )}

      {/* ================================== */}
      {/* QUESTION DETAILS MODAL */}
      {/* ================================== */}

      {selectedQuestion && (
        <div
          className="question-modal-overlay"
          onClick={() => setSelectedQuestion(null)}
        >
          <div
            className="question-details-modal"
            onClick={(event) => event.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div className="question-modal-header">
              <div>
                <h2>Question Details</h2>
                <p>Review complete question information.</p>
              </div>

              <button
                type="button"
                className="question-modal-close"
                onClick={() => setSelectedQuestion(null)}
              >
                ×
              </button>
            </div>

            {/* QUESTION METADATA */}
            <div className="question-modal-meta">
              <div>
                <span>Subject</span>
                <strong>{selectedQuestion.subject}</strong>
              </div>

              <div>
                <span>Topic</span>
                <strong>{selectedQuestion.topic}</strong>
              </div>

              <div>
                <span>Difficulty</span>
                <strong>{selectedQuestion.difficulty}</strong>
              </div>

              <div>
                <span>Status</span>
                {getStatusBadge(selectedQuestion.status)}
              </div>
            </div>

            {/* QUESTION TEXT */}
            <div className="question-modal-content">
              <h3>Question</h3>

              <p>{selectedQuestion.questionText}</p>
            </div>

            {/* ANSWER OPTIONS */}
            <div className="question-modal-content">
              <h3>Answer Options</h3>

              <div className="question-modal-options">
                {(selectedQuestion.options || []).map((option, index) => {
                  const isCorrect = index === selectedQuestion.correctAnswer;

                  return (
                    <div
                      key={index}
                      className={`question-modal-option ${
                        isCorrect ? "correct" : ""
                      }`}
                    >
                      <span className="question-option-letter">
                        {String.fromCharCode(65 + index)}
                      </span>

                      <span>{option}</span>

                      {isCorrect && (
                        <span className="question-correct-label">
                          Correct Answer
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* EXPLANATION */}
            <div className="question-modal-content">
              <h3>Explanation</h3>

              <p>
                {selectedQuestion.explanation ||
                  "No explanation has been added."}
              </p>
            </div>

            {/* MODAL FOOTER */}
            <div className="question-modal-footer">
              <div className="question-modal-actions">
                {/* PUBLISH BUTTON */}
                {selectedQuestion.status !== "published" &&
                  selectedQuestion.status !== "archived" && (
                    <button
                      type="button"
                      className="question-publish-button"
                      disabled={actionLoading === selectedQuestion._id}
                      onClick={() =>
                        handlePublishQuestion(selectedQuestion._id)
                      }
                    >
                      {actionLoading === selectedQuestion._id
                        ? "Processing..."
                        : "Publish Question"}
                    </button>
                  )}

                {/* ARCHIVE BUTTON */}
                {selectedQuestion.status !== "archived" && (
                  <button
                    type="button"
                    className="question-archive-button"
                    disabled={actionLoading === selectedQuestion._id}
                    onClick={() => handleArchiveQuestion(selectedQuestion._id)}
                  >
                    Archive
                  </button>
                )}

                {/* RESTORE BUTTON */}
                {selectedQuestion.status === "archived" && (
                  <button
                    type="button"
                    className="question-restore-button"
                    disabled={actionLoading === selectedQuestion._id}
                    onClick={() => handleRestoreQuestion(selectedQuestion._id)}
                  >
                    {actionLoading === selectedQuestion._id
                      ? "Processing..."
                      : "Restore Question"}
                  </button>
                )}

                {/* EDIT BUTTON */}
                <button
                  type="button"
                  className="question-edit-button"
                  onClick={() => handleEditQuestion(selectedQuestion)}
                  disabled={actionLoading === selectedQuestion._id}
                >
                  Edit Question
                </button>
              </div>

              <button type="button" onClick={() => setSelectedQuestion(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminQuestions;

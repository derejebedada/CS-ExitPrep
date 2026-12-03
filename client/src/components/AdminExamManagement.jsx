
import { useEffect, useState } from "react";

import {
  getAllExams,
  getExamStatistics,
  getCurriculum,
  createExam,
  publishExam,
  archiveExam,
  restoreExam,
  toggleExamStatus,
  permanentlyDeleteExam,
} from "../services/api";

import "./AdminExamManagement.css";

const initialForm = {
  title: "",
  description: "",
  type: "mock",
  totalQuestions: 100,
  durationMinutes: 120,
  passMarkPercent: 50,
  blueprint: [],
  difficultyMix: {
    easy: 30,
    medium: 50,
    hard: 20,
  },
  shuffleQuestions: true,
  shuffleOptions: true,
};

function AdminExamManagement() {
  const [exams, setExams] = useState([]);
  const [statistics, setStatistics] = useState({});
  const [curriculum, setCurriculum] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Load exams, statistics, and curriculum
  const loadExamData = async () => {
    try {
      setLoading(true);
      setError("");

      const [examResponse, statisticsResponse, curriculumResponse] =
        await Promise.all([
          getAllExams(),
          getExamStatistics(),
          getCurriculum(),
        ]);

      setExams(examResponse.exams || []);
      setStatistics(statisticsResponse.statistics || []);
      setCurriculum(
        (curriculumResponse.curriculum || []).filter(
          (theme) => theme.isActive
        )
      );
    } catch (error) {
      setError(error.message || "Failed to load exam data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExamData();
  }, []);

  // Update a normal form field
  const handleFormChange = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]:
        type === "checkbox"
          ? checked
          : type === "number"
            ? Number(value)
            : value,
    }));
  };

  // Update a theme's blueprint percentage
  const handleBlueprintChange = (themeId, value) => {
    setFormData((previous) => {
      const existing = previous.blueprint.find(
        (item) => item.theme === themeId
      );

      const updatedBlueprint = existing
        ? previous.blueprint.map((item) =>
            item.theme === themeId
              ? { ...item, percent: Number(value) }
              : item
          )
        : [
            ...previous.blueprint,
            { theme: themeId, percent: Number(value) },
          ];

      return {
        ...previous,
        blueprint: updatedBlueprint,
      };
    });
  };

  // Update difficulty percentages
  const handleDifficultyChange = (difficulty, value) => {
    setFormData((previous) => ({
      ...previous,
      difficultyMix: {
        ...previous.difficultyMix,
        [difficulty]: Number(value),
      },
    }));
  };

  const blueprintTotal = formData.blueprint.reduce(
    (total, item) => total + item.percent,
    0
  );

  const difficultyTotal = Object.values(
    formData.difficultyMix
  ).reduce((total, value) => total + value, 0);

  // Create exam
  const handleCreateExam = async (event) => {
    event.preventDefault();

    setFormError("");

    if (blueprintTotal !== 100) {
      setFormError("Theme blueprint percentages must total exactly 100%.");
      return;
    }

    if (difficultyTotal !== 100) {
      setFormError("Difficulty percentages must total exactly 100%.");
      return;
    }

    if (formData.blueprint.length === 0) {
      setFormError("Select at least one curriculum theme.");
      return;
    }

    try {
      setSaving(true);

      await createExam(formData);

      setFormData(initialForm);
      setShowCreateForm(false);

      await loadExamData();
    } catch (error) {
      setFormError(error.message || "Failed to create exam.");
    } finally {
      setSaving(false);
    }
  };

  // Handle existing exam actions
  const handleExamAction = async (examId, action) => {
    try {
      setActionLoading(examId);

      if (action === "publish") {
        await publishExam(examId);
      } else if (action === "archive") {
        await archiveExam(examId);
      } else if (action === "restore") {
        await restoreExam(examId);
      } else if (action === "toggle") {
        await toggleExamStatus(examId);
      } else if (action === "delete") {
        const confirmed = window.confirm(
          "Are you sure you want to permanently delete this exam?"
        );

        if (!confirmed) return;

        await permanentlyDeleteExam(examId);
      }

      await loadExamData();
    } catch (error) {
      alert(error.message || "Exam action failed.");
    } finally {
      setActionLoading("");
    }
  };

  if (loading) {
    return (
      <div className="admin-exam-loading">
        Loading exam management...
      </div>
    );
  }

  return (
    <div className="admin-exam-management">

      {/* PAGE HEADER */}
      <div className="admin-exam-header">
        <div>
          <h1>Exam Management</h1>
          <p>Create, organize, and manage national exit exam assessments.</p>
        </div>

        <button
          className="admin-exam-primary-button"
          onClick={() => {
            setFormError("");
            setShowCreateForm((previous) => !previous);
          }}
        >
          {showCreateForm ? "Cancel" : "+ Create Exam"}
        </button>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="admin-exam-error">
          {error}
          <button onClick={loadExamData}>Retry</button>
        </div>
      )}

      {/* CREATE EXAM FORM */}
      {showCreateForm && (
        <form
          className="admin-exam-create-form"
          onSubmit={handleCreateExam}
        >
          <div className="admin-exam-form-heading">
            <h2>Create New Exam</h2>
            <p>Configure the assessment before saving it as a draft.</p>
          </div>

          {formError && (
            <div className="admin-exam-error">
              {formError}
            </div>
          )}

          {/* BASIC INFORMATION */}
          <div className="admin-exam-form-section">
            <h3>1. Basic Information</h3>

            <label>
              Exam Title
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleFormChange}
                placeholder="Example: Full National Exit Exam Mock 1"
                minLength={3}
                maxLength={150}
                required
              />
            </label>

            <label>
              Description
              <textarea
                name="description"
                value={formData.description}
                onChange={handleFormChange}
                placeholder="Describe this examination..."
                maxLength={1000}
              />
            </label>

            <label>
              Exam Type
              <select
                name="type"
                value={formData.type}
                onChange={handleFormChange}
              >
                <option value="mock">Mock Exam</option>
                <option value="diagnostic">Diagnostic Exam</option>
              </select>
            </label>
          </div>

          {/* EXAM CONFIGURATION */}
          <div className="admin-exam-form-section">
            <h3>2. Exam Configuration</h3>

            <div className="admin-exam-form-grid">
              <label>
                Total Questions
                <input
                  type="number"
                  name="totalQuestions"
                  min="5"
                  max="200"
                  value={formData.totalQuestions}
                  onChange={handleFormChange}
                  required
                />
              </label>

              <label>
                Duration (Minutes)
                <input
                  type="number"
                  name="durationMinutes"
                  min="5"
                  max="360"
                  value={formData.durationMinutes}
                  onChange={handleFormChange}
                  required
                />
                <small>
                  {Math.floor(formData.durationMinutes / 60)} hours{" "}
                  {formData.durationMinutes % 60} minutes
                </small>
              </label>

              <label>
                Pass Mark (%)
                <input
                  type="number"
                  name="passMarkPercent"
                  min="0"
                  max="100"
                  value={formData.passMarkPercent}
                  onChange={handleFormChange}
                />
              </label>
            </div>
          </div>

          {/* CURRICULUM BLUEPRINT */}
          <div className="admin-exam-form-section">
            <h3>3. Curriculum Blueprint</h3>
            <p>
              Set how much of the exam should come from each theme.
              The total must equal 100%.
            </p>

            <div className="admin-exam-blueprint-list">
              {curriculum.map((theme) => {
                const selectedTheme = formData.blueprint.find(
                  (item) => item.theme === theme._id
                );

                return (
                  <label key={theme._id}>
                    <span>{theme.name}</span>

                    <div className="admin-exam-percentage-input">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={selectedTheme?.percent ?? 0}
                        onChange={(event) =>
                          handleBlueprintChange(
                            theme._id,
                            event.target.value
                          )
                        }
                      />
                      <span>%</span>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="admin-exam-total">
              Blueprint Total:
              <strong className={blueprintTotal === 100 ? "valid" : "invalid"}>
                {blueprintTotal}%
              </strong>
            </div>
          </div>

          {/* DIFFICULTY MIX */}
          <div className="admin-exam-form-section">
            <h3>4. Difficulty Distribution</h3>
            <p>
              Choose the percentage of easy, medium, and hard questions.
              The total must equal 100%.
            </p>

            <div className="admin-exam-form-grid">
              {["easy", "medium", "hard"].map((difficulty) => (
                <label key={difficulty}>
                  {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} (%)
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={formData.difficultyMix[difficulty]}
                    onChange={(event) =>
                      handleDifficultyChange(
                        difficulty,
                        event.target.value
                      )
                    }
                  />
                </label>
              ))}
            </div>

            <div className="admin-exam-total">
              Difficulty Total:
              <strong className={difficultyTotal === 100 ? "valid" : "invalid"}>
                {difficultyTotal}%
              </strong>
            </div>
          </div>

          {/* QUESTION OPTIONS */}
          <div className="admin-exam-form-section">
            <h3>5. Question Options</h3>

            <label className="admin-exam-checkbox-label">
              <input
                type="checkbox"
                name="shuffleQuestions"
                checked={formData.shuffleQuestions}
                onChange={handleFormChange}
              />
              Shuffle question order
            </label>

            <label className="admin-exam-checkbox-label">
              <input
                type="checkbox"
                name="shuffleOptions"
                checked={formData.shuffleOptions}
                onChange={handleFormChange}
              />
              Shuffle answer options
            </label>
          </div>

          <div className="admin-exam-form-actions">
            <button
              type="button"
              className="admin-exam-refresh-button"
              onClick={() => {
                setShowCreateForm(false);
                setFormData(initialForm);
                setFormError("");
              }}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="admin-exam-primary-button"
              disabled={saving}
            >
              {saving ? "Creating..." : "Create Exam"}
            </button>
          </div>
        </form>
      )}

      {/* STATISTICS */}
      <div className="admin-exam-statistics">
        <div className="admin-exam-stat-card">
          <span>Total Exams</span>
          <strong>{statistics.totalExams ?? 0}</strong>
        </div>

        <div className="admin-exam-stat-card">
          <span>Published</span>
          <strong>{statistics.publishedExams ?? 0}</strong>
        </div>

        <div className="admin-exam-stat-card">
          <span>Drafts</span>
          <strong>{statistics.draftExams ?? 0}</strong>
        </div>

        <div className="admin-exam-stat-card">
          <span>Archived</span>
          <strong>{statistics.archivedExams ?? 0}</strong>
        </div>

        <div className="admin-exam-stat-card">
          <span>Active</span>
          <strong>{statistics.activeExams ?? 0}</strong>
        </div>

        <div className="admin-exam-stat-card">
          <span>Inactive</span>
          <strong>{statistics.inactiveExams ?? 0}</strong>
        </div>
      </div>

      {/* EXAM LIST */}
      <div className="admin-exam-list-section">
        <div className="admin-exam-list-header">
          <div>
            <h2>All Exams</h2>
            <p>Manage your diagnostic and mock examinations.</p>
          </div>

          <button
            className="admin-exam-refresh-button"
            onClick={loadExamData}
          >
            Refresh
          </button>
        </div>

        {exams.length === 0 ? (
          <div className="admin-exam-empty">
            <div className="admin-exam-empty-icon">📚</div>
            <h3>No exams created yet</h3>
            <p>
              Create your first exam to start managing student assessments.
            </p>
          </div>
        ) : (
          <div className="admin-exam-table-wrapper">
            <table className="admin-exam-table">
              <thead>
                <tr>
                  <th>Exam Title</th>
                  <th>Type</th>
                  <th>Questions</th>
                  <th>Duration</th>
                  <th>Status</th>
                  <th>Availability</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {exams.map((exam) => (
                  <tr key={exam._id}>
                    <td>
                      <strong>{exam.title}</strong>
                      <small>{exam.description || "No description"}</small>
                    </td>

                    <td>
                      {exam.type === "diagnostic" ? "Diagnostic" : "Mock"}
                    </td>

                    <td>{exam.totalQuestions}</td>
                    <td>{exam.durationMinutes} min</td>

                    <td>
                      <span className={`admin-exam-status ${exam.status}`}>
                        {exam.status}
                      </span>
                    </td>

                    <td>{exam.isActive ? "Active" : "Inactive"}</td>

                    <td>
                      <div className="admin-exam-actions">
                        {exam.status === "draft" && (
                          <button
                            disabled={actionLoading === exam._id}
                            onClick={() =>
                              handleExamAction(exam._id, "publish")
                            }
                          >
                            Publish
                          </button>
                        )}

                        {exam.status === "published" && (
                          <>
                            <button
                              disabled={actionLoading === exam._id}
                              onClick={() =>
                                handleExamAction(exam._id, "toggle")
                              }
                            >
                              {exam.isActive ? "Deactivate" : "Activate"}
                            </button>

                            <button
                              disabled={actionLoading === exam._id}
                              onClick={() =>
                                handleExamAction(exam._id, "archive")
                              }
                            >
                              Archive
                            </button>
                          </>
                        )}

                        {exam.status === "archived" && (
                          <button
                            disabled={actionLoading === exam._id}
                            onClick={() =>
                              handleExamAction(exam._id, "restore")
                            }
                          >
                            Restore
                          </button>
                        )}

                        {exam.status !== "published" && (
                          <button
                            className="admin-exam-delete-button"
                            disabled={actionLoading === exam._id}
                            onClick={() =>
                              handleExamAction(exam._id, "delete")
                            }
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminExamManagement;

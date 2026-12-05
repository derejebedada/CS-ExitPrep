
import { useEffect, useMemo, useState } from "react";
import LoadingScreen from "./LoadingScreen";

import {
  getCurriculum,
  getAllLearningMaterials,
  createLearningMaterial,
  updateLearningMaterial,
  publishLearningMaterial,
  archiveLearningMaterial,
  restoreLearningMaterial,
  uploadLearningMaterialDocument,
} from "../services/api";

import "./AdminLearningMaterials.css";

const initialFormData = {
  themeId: "",
  subjectId: "",
  topicId: "",
  title: "",
  summary: "",
  content: "",
  order: 0,
};

function AdminLearningMaterials() {
  // ========================================
  // 1. STATE MANAGEMENT
  // ========================================

  const [materials, setMaterials] = useState([]);
  const [curriculum, setCurriculum] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState("");

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingMaterialId, setEditingMaterialId] = useState(null);

  const [formData, setFormData] = useState(initialFormData);

  // New document upload state
  const [materialType, setMaterialType] = useState("text");
  const [selectedFile, setSelectedFile] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedMaterial, setSelectedMaterial] = useState(null);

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
  // 3. LOAD DATA
  // ========================================

  const loadMaterials = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAllLearningMaterials();

      setMaterials(data.materials || []);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadCurriculum = async () => {
    try {
      const data = await getCurriculum();

      setCurriculum(data.curriculum || []);
    } catch (error) {
      setError(error.message);
    }
  };

  useEffect(() => {
    loadMaterials();
    loadCurriculum();
  }, []);

  // ========================================
  // 4. FORM HANDLERS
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

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    setError("");
    setSelectedFile(null);

    if (!file) return;

    const allowedExtensions = [".pdf", ".doc", ".docx"];

    const extension = file.name
      .substring(file.name.lastIndexOf("."))
      .toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      setError("Only PDF, DOC, and DOCX files are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("File size must not exceed 10 MB.");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
  };

  const resetForm = () => {
    setFormData({ ...initialFormData });
    setSelectedFile(null);
    setMaterialType("text");
    setShowForm(false);
    setEditingMaterialId(null);
  };

  // ========================================
  // 5. CREATE OR UPDATE MATERIAL
  // ========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      let data;

      const isEditing = Boolean(editingMaterialId);

      if (isEditing) {
        // Existing Markdown or document metadata update
        const materialData = {
          topicId: formData.topicId,
          title: formData.title.trim(),
          summary: formData.summary.trim(),
          content: formData.content.trim(),
          order: Number(formData.order),
        };

        data = await updateLearningMaterial(
          editingMaterialId,
          materialData
        );
      } else if (materialType === "document") {
        // New document upload
        if (!selectedFile) {
          setError("Please select a document to upload.");
          return;
        }

        const uploadData = new FormData();

        uploadData.append("document", selectedFile);
        uploadData.append("topicId", formData.topicId);
        uploadData.append("title", formData.title.trim());
        uploadData.append("summary", formData.summary.trim());
        uploadData.append("order", String(Number(formData.order)));

        data = await uploadLearningMaterialDocument(uploadData);
      } else {
        // Existing Markdown material creation
        const materialData = {
          topicId: formData.topicId,
          title: formData.title.trim(),
          summary: formData.summary.trim(),
          content: formData.content.trim(),
          order: Number(formData.order),
        };

        data = await createLearningMaterial(materialData);
      }

      resetForm();

      await loadMaterials();

      setSuccessMessage(
        data.message ||
          (isEditing
            ? "Learning material updated successfully."
            : materialType === "document"
              ? "Document uploaded successfully."
              : "Learning material created successfully.")
      );
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // 6. EDIT MATERIAL
  // ========================================

  const handleEdit = (material) => {
    const topicId = String(
      material.topic?._id || material.topic || ""
    );

    let themeId = "";
    let subjectId = "";

    for (const theme of curriculum) {
      for (const subject of theme.subjects || []) {
        const matchingTopic = (subject.topics || []).find(
          (topic) => String(topic._id) === topicId
        );

        if (matchingTopic) {
          themeId = String(theme._id);
          subjectId = String(subject._id);
          break;
        }
      }

      if (themeId) break;
    }

    const hasDocument = Boolean(material.file?.url);

    setFormData({
      themeId,
      subjectId,
      topicId,
      title: material.title || "",
      summary: material.summary || "",
      content: material.content || "",
      order: material.order ?? 0,
    });

    setMaterialType(hasDocument ? "document" : "text");
    setSelectedFile(null);

    setEditingMaterialId(material._id);
    setShowForm(true);
    setSelectedMaterial(null);
    setError("");
    setSuccessMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ========================================
  // 7. MATERIAL ACTIONS
  // ========================================

  const handlePublish = async (materialId) => {
    try {
      setActionLoading(materialId);
      setError("");
      setSuccessMessage("");

      const data = await publishLearningMaterial(materialId);

      setSelectedMaterial(null);
      await loadMaterials();

      setSuccessMessage(
        data.message || "Learning material published successfully."
      );
    } catch (error) {
      setError(error.message);
    } finally {
      setActionLoading("");
    }
  };

  const handleArchive = async (materialId) => {
    const confirmed = window.confirm(
      "Are you sure you want to archive this learning material? Students will no longer be able to access it."
    );

    if (!confirmed) return;

    try {
      setActionLoading(materialId);
      setError("");
      setSuccessMessage("");

      const data = await archiveLearningMaterial(materialId);

      setSelectedMaterial(null);
      await loadMaterials();

      setSuccessMessage(
        data.message || "Learning material archived successfully."
      );
    } catch (error) {
      setError(error.message);
    } finally {
      setActionLoading("");
    }
  };

  const handleRestore = async (materialId) => {
    try {
      setActionLoading(materialId);
      setError("");
      setSuccessMessage("");

      const data = await restoreLearningMaterial(materialId);

      setSelectedMaterial(null);
      await loadMaterials();

      setSuccessMessage(
        data.message || "Learning material restored successfully."
      );
    } catch (error) {
      setError(error.message);
    } finally {
      setActionLoading("");
    }
  };

  // ========================================
  // 8. SEARCH AND FILTER
  // ========================================

  const filteredMaterials = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return materials.filter((material) => {
      const matchesSearch =
        (material.title || "").toLowerCase().includes(searchValue) ||
        (material.summary || "").toLowerCase().includes(searchValue) ||
        (material.topic?.title || "").toLowerCase().includes(searchValue) ||
        (material.subject?.name || "").toLowerCase().includes(searchValue) ||
        (material.file?.originalName || "").toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "all" || material.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [materials, search, statusFilter]);

  const materialStats = {
    total: materials.length,
    draft: materials.filter((item) => item.status === "draft").length,
    published: materials.filter((item) => item.status === "published").length,
    archived: materials.filter((item) => item.status === "archived").length,
  };

  // ========================================
  // 9. STATUS BADGE
  // ========================================

  const getStatusBadge = (status) => {
    const statusLabels = {
      draft: "Draft",
      published: "Published",
      archived: "Archived",
    };

    return (
      <span className={`material-status-badge status-${status}`}>
        {statusLabels[status] || status || "Unknown"}
      </span>
    );
  };

  // ========================================
  // 10. LOADING SCREEN
  // ========================================

 if (loading && materials.length === 0) {
  return (
    <LoadingScreen
      title="Loading learning materials..."
      message="Retrieving your educational resources from the database."
    />
  );
}

  // ========================================
  // 11. MAIN INTERFACE
  // ========================================

  return (
    <div className="admin-learning-materials">

      {/* PAGE HEADER */}
      <div className="learning-materials-heading">
        <div>
          <h2>Learning Materials</h2>
          <p>
            Create, organize, and publish learning materials for students.
          </p>
        </div>

        <div className="learning-material-header-actions">
          <button
            type="button"
            onClick={loadMaterials}
            disabled={loading}
          >
            Refresh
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
            {showForm ? "Cancel" : "+ Create Material"}
          </button>
        </div>
      </div>

      {/* STATISTICS */}
      <div className="learning-material-stats">
        <div className="learning-material-stat-card">
          <span>Total Materials</span>
          <h3>{materialStats.total}</h3>
        </div>

        <div className="learning-material-stat-card">
          <span>Draft</span>
          <h3>{materialStats.draft}</h3>
        </div>

        <div className="learning-material-stat-card">
          <span>Published</span>
          <h3>{materialStats.published}</h3>
        </div>

        <div className="learning-material-stat-card">
          <span>Archived</span>
          <h3>{materialStats.archived}</h3>
        </div>
      </div>

      {/* SUCCESS MESSAGE */}
      {successMessage && (
        <div className="material-success-message">
          {successMessage}
        </div>
      )}

      {/* ERROR MESSAGE */}
      {error && (
        <div className="admin-error">
          {error}
        </div>
      )}

      {/* ================================== */}
      {/* CREATE / EDIT FORM */}
      {/* ================================== */}

      {showForm && (
        <form
          className="learning-material-form"
          onSubmit={handleSubmit}
        >
          <div className="learning-material-form-heading">
            <div>
              <h3>
                {editingMaterialId
                  ? "Edit Learning Material"
                  : "Create New Learning Material"}
              </h3>

              <p>
                Add educational content to your curriculum.
              </p>
            </div>
          </div>

          {/* MATERIAL TYPE */}
          {!editingMaterialId && (
            <div className="material-form-group">
              <label htmlFor="material-type">Material Type</label>

              <select
                id="material-type"
                value={materialType}
                onChange={(event) => {
                  setMaterialType(event.target.value);
                  setSelectedFile(null);
                  setError("");
                }}
              >
                <option value="text">Written Content (Markdown)</option>
                <option value="document">Upload Document (PDF / DOC / DOCX)</option>
              </select>
            </div>
          )}

          {/* THEME */}
          <div className="material-form-group">
            <label htmlFor="material-theme">Theme</label>

            <select
              id="material-theme"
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
          <div className="material-form-group">
            <label htmlFor="material-subject">Subject</label>

            <select
              id="material-subject"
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
          <div className="material-form-group">
            <label htmlFor="material-topic">Topic</label>

            <select
              id="material-topic"
              value={formData.topicId}
              onChange={(event) =>
                setFormData((previous) => ({
                  ...previous,
                  topicId: event.target.value,
                }))
              }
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

          {/* TITLE */}
          <div className="material-form-group">
            <label htmlFor="material-title">Material Title</label>

            <input
              id="material-title"
              name="title"
              type="text"
              value={formData.title}
              onChange={handleInputChange}
              placeholder="Enter material title..."
              minLength="2"
              maxLength="200"
              required
            />
          </div>

          {/* SUMMARY */}
          <div className="material-form-group">
            <label htmlFor="material-summary">Summary</label>

            <textarea
              id="material-summary"
              name="summary"
              value={formData.summary}
              onChange={handleInputChange}
              placeholder="Write a short description of this material..."
              rows="3"
              maxLength="1000"
            />
          </div>

          {/* MARKDOWN CONTENT */}
          {materialType === "text" && (
            <div className="material-form-group">
              <label htmlFor="material-content">
                Learning Content (Markdown supported)
              </label>

              <textarea
                id="material-content"
                name="content"
                value={formData.content}
                onChange={handleInputChange}
                placeholder={`# Introduction

Write your learning notes here...

## Key Concepts

- First concept
- Second concept

## Summary

Write a short summary...`}
                rows="16"
                required
              />

              <small>
                You can use Markdown headings, lists, bold text, links, and code blocks.
              </small>
            </div>
          )}

          {/* DOCUMENT UPLOAD */}
          {materialType === "document" && (
            <div className="material-form-group">
              <label htmlFor="material-document">
                Learning Document
              </label>

              {editingMaterialId ? (
                <>
                  <p>
                    Current document:{" "}
                    <strong>
                      {selectedMaterial?.file?.originalName || "Uploaded document"}
                    </strong>
                  </p>

                  {selectedMaterial?.file?.url && (
                    <a
                      href={selectedMaterial.file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open current document
                    </a>
                  )}

                  <small>
                    The current document will be retained while you update its title,
                    summary, or display order.
                  </small>
                </>
              ) : (
                <>
                  <input
                    id="material-document"
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={handleFileChange}
                    required
                  />

                  <small>
                    Supported formats: PDF, DOC, DOCX. Maximum file size: 10 MB.
                  </small>

                  {selectedFile && (
                    <div className="selected-document-info">
                      <strong>Selected document:</strong>
                      <p>{selectedFile.name}</p>
                      <p>
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ORDER */}
          <div className="material-form-group">
            <label htmlFor="material-order">Display Order</label>

            <input
              id="material-order"
              name="order"
              type="number"
              min="0"
              value={formData.order}
              onChange={handleInputChange}
            />
          </div>

          {/* FORM ACTIONS */}
          <div className="material-form-actions">
            <button
              type="button"
              onClick={resetForm}
              disabled={saving}
            >
              Cancel
            </button>

            <button type="submit" disabled={saving}>
              {saving
                ? materialType === "document" && !editingMaterialId
                  ? "Uploading Document..."
                  : "Saving..."
                : editingMaterialId
                  ? "Save Changes"
                  : materialType === "document"
                    ? "Upload Document"
                    : "Create Material"}
            </button>
          </div>
        </form>
      )}

      {/* ================================== */}
      {/* SEARCH AND FILTER */}
      {/* ================================== */}

      <div className="learning-material-toolbar">
        <input
          type="text"
          placeholder="Search materials, subjects, or topics..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="all">All Materials</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* ================================== */}
      {/* MATERIALS TABLE */}
      {/* ================================== */}

      <div className="learning-material-table-wrapper">
        <table className="learning-material-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Subject</th>
              <th>Topic</th>
              <th>Type</th>
              <th>Order</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredMaterials.length > 0 ? (
              filteredMaterials.map((material) => (
                <tr key={material._id}>
                  <td>{material.title}</td>

                  <td>{material.subject?.name || "—"}</td>

                  <td>{material.topic?.title || "—"}</td>

                  <td>
                    {material.file?.url
                      ? material.file.format?.toUpperCase() || "Document"
                      : "Markdown"}
                  </td>

                  <td>{material.order ?? 0}</td>

                  <td>{getStatusBadge(material.status)}</td>

                  <td>
                    <div className="material-row-actions">
                      <button
                        type="button"
                        onClick={() => setSelectedMaterial(material)}
                      >
                        View
                      </button>

                      <button
                        type="button"
                        onClick={() => handleEdit(material)}
                        disabled={Boolean(actionLoading)}
                      >
                        Edit
                      </button>

                      {material.status !== "published" &&
                        material.status !== "archived" && (
                          <button
                            type="button"
                            onClick={() => handlePublish(material._id)}
                            disabled={Boolean(actionLoading)}
                          >
                            {actionLoading === material._id
                              ? "Processing..."
                              : "Publish"}
                          </button>
                        )}

                      {material.status !== "archived" && (
                        <button
                          type="button"
                          onClick={() => handleArchive(material._id)}
                          disabled={Boolean(actionLoading)}
                        >
                          Archive
                        </button>
                      )}

                      {material.status === "archived" && (
                        <button
                          type="button"
                          onClick={() => handleRestore(material._id)}
                          disabled={Boolean(actionLoading)}
                        >
                          {actionLoading === material._id
                            ? "Processing..."
                            : "Restore"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7">
                  No learning materials found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="learning-material-results">
        Showing {filteredMaterials.length} of {materials.length} materials
      </p>

      {/* ================================== */}
      {/* MATERIAL DETAILS MODAL */}
      {/* ================================== */}

      {selectedMaterial && (
        <div
          className="material-modal-overlay"
          onClick={() => setSelectedMaterial(null)}
        >
          <div
            className="material-details-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="material-modal-header">
              <div>
                <h2>{selectedMaterial.title}</h2>
                <p>Learning material details</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedMaterial(null)}
              >
                ×
              </button>
            </div>

            <div className="material-modal-meta">
              <p>
                <strong>Subject:</strong>{" "}
                {selectedMaterial.subject?.name || "—"}
              </p>

              <p>
                <strong>Topic:</strong>{" "}
                {selectedMaterial.topic?.title || "—"}
              </p>

              <p>
                <strong>Module:</strong>{" "}
                {selectedMaterial.module?.title || "—"}
              </p>

              <p>
                <strong>Status:</strong>{" "}
                {getStatusBadge(selectedMaterial.status)}
              </p>

              <p>
                <strong>Order:</strong>{" "}
                {selectedMaterial.order ?? 0}
              </p>
            </div>

            <div className="material-modal-content">
              <h3>Summary</h3>

              <p>
                {selectedMaterial.summary || "No summary provided."}
              </p>

              {selectedMaterial.file?.url ? (
                <>
                  <h3>Uploaded Document</h3>

                  <p>
                    <strong>Filename:</strong>{" "}
                    {selectedMaterial.file.originalName}
                  </p>

                  <p>
                    <strong>Format:</strong>{" "}
                    {selectedMaterial.file.format?.toUpperCase()}
                  </p>

                  <p>
                    <strong>Size:</strong>{" "}
                    {(
                      selectedMaterial.file.size /
                      (1024 * 1024)
                    ).toFixed(2)} MB
                  </p>

                  <a
                    href={selectedMaterial.file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open Uploaded Document
                  </a>
                </>
              ) : (
                <>
                  <h3>Learning Content</h3>
                  <pre>
                    {selectedMaterial.content || "No content available."}
                  </pre>
                </>
              )}
            </div>

            <div className="material-modal-footer">
              <button
                type="button"
                onClick={() => handleEdit(selectedMaterial)}
              >
                Edit Material
              </button>

              <button
                type="button"
                onClick={() => setSelectedMaterial(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminLearningMaterials;

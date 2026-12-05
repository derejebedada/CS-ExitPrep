import { useEffect, useState } from "react";
import LoadingScreen from "./LoadingScreen";
import { getAllStudents, updateStudentStatus } from "../services/api";
import "./AdminStudents.css";

function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [updatingStudentId, setUpdatingStudentId] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  // Load students from MongoDB
  const loadStudents = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAllStudents();

      setStudents(data.students);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };
  // Activate or deactivate a student
  const handleStudentStatus = async (student) => {
    const newStatus = !student.isActive;

    try {
      setUpdatingStudentId(student._id);
      setSuccessMessage("");
      setError("");

      const data = await updateStudentStatus(student._id, newStatus);

      setStudents((previousStudents) =>
        previousStudents.map((item) =>
          item._id === student._id
            ? { ...item, isActive: data.student.isActive }
            : item,
        ),
      );

      // Update selected student in the modal too
      setSelectedStudent((previous) =>
        previous?._id === student._id
          ? { ...previous, isActive: data.student.isActive }
          : previous,
      );

      setSuccessMessage(data.message);
    } catch (error) {
      setError(error.message);
    } finally {
      setUpdatingStudentId(null);
    }
  };

  // Load students when page opens
  useEffect(() => {
    loadStudents();
  }, []);

  // Search and filter students
  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      (student.fullName || "").toLowerCase().includes(search.toLowerCase()) ||
      (student.email || "").toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && student.isActive) ||
      (statusFilter === "inactive" && !student.isActive);

    return matchesSearch && matchesStatus;
  });

 if (loading) {
  return (
    <LoadingScreen
      title="Loading student records..."
      message="Retrieving student information from the database."
    />
  );
}

  return (
    <div className="admin-students">
      <div className="admin-students-heading">
        <div>
          <h2>Student Management</h2>
          <p>Manage registered CS ExitPrep students.</p>
        </div>
      </div>

      <div className="student-summary">
        <div>
          <span>Total Students</span>
          <strong>{students.length}</strong>
        </div>

        <div>
          <span>Active Students</span>
          <strong>
            {students.filter((student) => student.isActive).length}
          </strong>
        </div>

        <div>
          <span>Inactive Students</span>
          <strong>
            {students.filter((student) => !student.isActive).length}
          </strong>
        </div>
      </div>
      {successMessage && (
        <div className="student-success-message">{successMessage}</div>
      )}
      {error && <div className="admin-error">{error}</div>}

      <div className="student-toolbar">
        <input
          type="text"
          placeholder="Search by name or email..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="all">All Students</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="student-table-wrapper">
        <table className="student-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>University</th>
              <th>Student ID</th>
              <th>Readiness</th>
              <th>Status</th>
              <th>Joined</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredStudents.length > 0 ? (
              filteredStudents.map((student) => (
                <tr key={student._id}>
                  <td>
                    <div className="student-identity">
                      <div className="student-avatar">
                        {(student.fullName || "S").charAt(0).toUpperCase()}
                      </div>

                      <div>
                        <strong>{student.fullName}</strong>
                        <small>{student.email}</small>
                      </div>
                    </div>
                  </td>

                  <td>{student.university || "Not provided"}</td>

                  <td>{student.studentId || "Not provided"}</td>

                  <td>{student.readinessScore}%</td>

                  <td>
                    <span
                      className={
                        student.isActive
                          ? "student-status active"
                          : "student-status inactive"
                      }
                    >
                      {student.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td>{new Date(student.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div className="student-action-buttons">
                      <button
                        className="student-view-button"
                        onClick={() => setSelectedStudent(student)}
                      >
                        View Details
                      </button>

                      <button
                        className={
                          student.isActive
                            ? "student-deactivate-button"
                            : "student-activate-button"
                        }
                        onClick={() => handleStudentStatus(student)}
                        disabled={updatingStudentId === student._id}
                      >
                        {updatingStudentId === student._id
                          ? "Updating..."
                          : student.isActive
                            ? "Deactivate"
                            : "Activate"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7">No students found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="student-results">
        Showing {filteredStudents.length} of {students.length} students
      </p>
      {selectedStudent && (
        <div
          className="student-modal-overlay"
          onClick={() => setSelectedStudent(null)}
        >
          <div
            className="student-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="student-modal-header">
              <div>
                <h2>Student Details</h2>
                <p>Complete student information</p>
              </div>

              <button
                className="student-modal-close"
                onClick={() => setSelectedStudent(null)}
              >
                ×
              </button>
            </div>

            <div className="student-modal-profile">
              <div className="student-modal-avatar">
                {(selectedStudent.fullName || "S").charAt(0).toUpperCase()}
              </div>

              <div>
                <h3>{selectedStudent.fullName}</h3>
                <p>{selectedStudent.email}</p>
              </div>
            </div>

            <div className="student-details-grid">
              <div className="student-detail-item">
                <span>University</span>
                <strong>{selectedStudent.university || "Not provided"}</strong>
              </div>

              <div className="student-detail-item">
                <span>Student ID</span>
                <strong>{selectedStudent.studentId || "Not provided"}</strong>
              </div>

              <div className="student-detail-item">
                <span>Graduation Year</span>
                <strong>
                  {selectedStudent.graduationYear || "Not provided"}
                </strong>
              </div>

              <div className="student-detail-item">
                <span>Readiness Score</span>
                <strong>{selectedStudent.readinessScore}%</strong>
              </div>

              <div className="student-detail-item">
                <span>Diagnostic Assessment</span>
                <strong>
                  {selectedStudent.diagnosticCompleted
                    ? "Completed"
                    : "Not completed"}
                </strong>
              </div>

              <div className="student-detail-item">
                <span>Account Status</span>
                <strong>
                  {selectedStudent.isActive ? "Active" : "Inactive"}
                </strong>
              </div>

              <div className="student-detail-item">
                <span>Registration Date</span>
                <strong>
                  {new Date(selectedStudent.createdAt).toLocaleDateString()}
                </strong>
              </div>

              <div className="student-detail-item">
                <span>Last Active</span>
                <strong>
                  {selectedStudent.lastActiveAt
                    ? new Date(selectedStudent.lastActiveAt).toLocaleString()
                    : "No activity recorded"}
                </strong>
              </div>
            </div>

            <div className="student-modal-footer">
              <button
                className={
                  selectedStudent.isActive
                    ? "student-deactivate-button"
                    : "student-activate-button"
                }
                onClick={() => handleStudentStatus(selectedStudent)}
                disabled={updatingStudentId === selectedStudent._id}
              >
                {updatingStudentId === selectedStudent._id
                  ? "Updating..."
                  : selectedStudent.isActive
                    ? "Deactivate Account"
                    : "Activate Account"}
              </button>

              <button onClick={() => setSelectedStudent(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminStudents;

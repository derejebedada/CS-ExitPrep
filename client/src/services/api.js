const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Reusable function for communicating with our backend
export const apiRequest = async (endpoint, options = {}) => {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,

    // Send and receive authentication cookies
    credentials: "include",

    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  // Read server response
  const data = await response.json();

  // Handle unsuccessful responses
  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
};

// ================================
// AUTHENTICATION API
// ================================

// Register a student
export const registerUser = async (fullName, email, password) => {
  return await apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify({ fullName, email, password }),
  });
};

// Login user
export const loginUser = async (email, password) => {
  return await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
};

// Google login
export const googleLoginUser = async (credential) => {
  return await apiRequest("/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential }),
  });
};

// Get current logged-in user
export const getCurrentUser = async () => {
  return await apiRequest("/auth/me");
};

// Logout user
export const logoutUser = async () => {
  return await apiRequest("/auth/logout", {
    method: "POST",
  });
};

// Get student profile
export const getStudentProfile = async () => {
  return await apiRequest("/auth/profile");
};

// Update student profile
export const updateStudentProfile = async (profileData) => {
  return await apiRequest("/auth/profile", {
    method: "PUT",
    body: JSON.stringify(profileData),
  });
};

// ================================
// ADMIN API
// ================================
// Get complete curriculum for students
export const getCurriculum = async () => {
  return await apiRequest("/questions/curriculum");
};

// Get admin dashboard statistics
export const getAdminStatistics = async () => {
  return await apiRequest("/admin/statistics");
};

// Get all registered students
export const getAllStudents = async () => {
  return await apiRequest("/admin/students");
};

// Activate or deactivate a student
export const updateStudentStatus = async (studentId, isActive) => {
  return await apiRequest(`/admin/students/${studentId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });
};

// ================================
// QUESTION MANAGEMENT API
// ================================

// Get all questions (Admin)
export const getAllQuestions = async () => {
  return await apiRequest("/admin/questions");
};

// Create a question (Admin)
export const createQuestion = async (questionData) => {
  return await apiRequest("/admin/questions", {
    method: "POST",
    body: JSON.stringify(questionData),
  });
};

// Update a question (Admin)
export const updateQuestion = async (questionId, questionData) => {
  return await apiRequest(`/admin/questions/${questionId}`, {
    method: "PUT",
    body: JSON.stringify(questionData),
  });
};

// Publish a question (Admin)
export const publishQuestion = async (questionId) => {
  return await apiRequest(`/admin/questions/${questionId}/publish`, {
    method: "PATCH",
  });
};

// Archive a question (Admin)
export const archiveQuestion = async (questionId) => {
  return await apiRequest(`/admin/questions/${questionId}`, {
    method: "DELETE",
  });
};
// Restore an archived question
export const restoreQuestion = async (questionId) => {
  return await apiRequest(`/admin/questions/${questionId}/restore`, {
    method: "PATCH",
  });
};
// Bulk publish selected questions
export const bulkPublishQuestions = async (questionIds) => {
  return await apiRequest("/admin/questions/bulk-publish", {
    method: "PATCH",
    body: JSON.stringify({ questionIds }),
  });
};

// Bulk archive selected questions
export const bulkArchiveQuestions = async (questionIds) => {
  return await apiRequest("/admin/questions/bulk-archive", {
    method: "PATCH",
    body: JSON.stringify({ questionIds }),
  });
};
// Bulk restore selected archived questions
export const bulkRestoreQuestions = async (questionIds) => {
  return await apiRequest("/admin/questions/bulk-restore", {
    method: "PATCH",
    body: JSON.stringify({ questionIds }),
  });
};
// Permanently delete an archived question
export const permanentlyDeleteQuestion = async (questionId) => {
  return await apiRequest(`/admin/questions/${questionId}/permanent`, {
    method: "DELETE",
  });
};
// Permanently delete multiple archived questions
export const bulkPermanentlyDeleteQuestions = async (questionIds) => {
  return await apiRequest('/admin/questions/bulk-permanent', {
    method: 'DELETE',
    body: JSON.stringify({ questionIds })
  })
}
// Get published questions for students
export const getPublishedQuestions = async () => {
  return await apiRequest("/questions");
};

// Submit an answer to a published question
export const submitQuestionAnswer = async (questionId, answer) => {
  return await apiRequest(`/questions/${questionId}/answer`, {
    method: "POST",
    body: JSON.stringify({ answer }),
  });
};


// ========================================
// MOCK EXAM API FUNCTIONS
// ========================================

// Start a mock exam
export const startMockExam = async (examData) => {
  return await apiRequest("/questions/mock-exam/start", {
    method: "POST",
    body: JSON.stringify(examData),
  });
};

// Submit a completed mock exam
export const submitMockExam = async (examData) => {
  return await apiRequest("/questions/mock-exam/submit", {
    method: "POST",
    body: JSON.stringify(examData),
  });
};


export const getMyAttempts = async () => {
  return await apiRequest("/questions/my-attempts");
};
export const getMyStatistics = async () => {
  return await apiRequest("/questions/my-statistics");
};

// Get real data for the student dashboard
export const getStudentDashboard = async () => {
  return await apiRequest("/questions/dashboard");
};
export const getStudyRecommendations = async () => {
  return await apiRequest("/questions/study-recommendations");
};

// ========================================
// STUDENT LEARNING MATERIAL API
// ========================================

// Get all published learning materials
export const getPublishedLearningMaterials = async (filters = {}) => {
  const params = new URLSearchParams();

  if (filters.subjectId) {
    params.append("subjectId", filters.subjectId);
  }

  if (filters.moduleId) {
    params.append("moduleId", filters.moduleId);
  }

  if (filters.topicId) {
    params.append("topicId", filters.topicId);
  }

  if (filters.search) {
    params.append("search", filters.search);
  }

  const query = params.toString();

  return await apiRequest(
    `/learning-materials${query ? `?${query}` : ""}`
  );
};

// Get published learning materials by module
export const getLearningMaterialsByModule = async (moduleId) => {
  return await apiRequest(`/learning-materials/modules/${moduleId}`);
};

// Get published learning materials by topic
export const getLearningMaterialsByTopic = async (topicId) => {
  return await apiRequest(`/learning-materials/topics/${topicId}`);
};

// Get one published learning material
export const getLearningMaterialById = async (materialId) => {
  return await apiRequest(`/learning-materials/${materialId}`);
};

// Get logged-in student's learning material progress
export const getMyMaterialProgress = async () => {
  return await apiRequest("/learning-materials/progress");
};

// Mark a learning material as completed
export const markMaterialCompleted = async (materialId) => {
  return await apiRequest(
    `/learning-materials/progress/${materialId}`,
    {
      method: "POST",
    }
  );
};

// ========================================
// ADMIN LEARNING MATERIAL API
// ========================================

// Get all learning materials (Admin)
export const getAllLearningMaterials = async () => {
  return await apiRequest("/admin/learning-materials");
};

// Create a learning material (Admin)
export const createLearningMaterial = async (materialData) => {
  return await apiRequest("/admin/learning-materials", {
    method: "POST",
    body: JSON.stringify(materialData),
  });
};

// Update a learning material (Admin)
export const updateLearningMaterial = async (materialId, materialData) => {
  return await apiRequest(`/admin/learning-materials/${materialId}`, {
    method: "PUT",
    body: JSON.stringify(materialData),
  });
};

// Publish a learning material (Admin)
export const publishLearningMaterial = async (materialId) => {
  return await apiRequest(
    `/admin/learning-materials/${materialId}/publish`,
    { method: "PATCH" }
  );
};

// Archive a learning material (Admin)
export const archiveLearningMaterial = async (materialId) => {
  return await apiRequest(
    `/admin/learning-materials/${materialId}/archive`,
    { method: "PATCH" }
  );
};

// Restore an archived learning material (Admin)
export const restoreLearningMaterial = async (materialId) => {
  return await apiRequest(
    `/admin/learning-materials/${materialId}/restore`,
    { method: "PATCH" }
  );
};

// Upload a PDF, DOC, or DOCX learning material (Admin)
export const uploadLearningMaterialDocument = async (formData) => {
  const response = await fetch(
    `${API_URL}/admin/learning-materials/upload`,
    {
      method: "POST",
      credentials: "include",
      body: formData,
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Document upload failed.");
  }

  return data;
};


// ==========================================
// AI TUTOR API
// ==========================================

export const sendTutorMessage = async (message, history = []) => {
  return await apiRequest("/ai-tutor/chat", {
    method: "POST",
    body: JSON.stringify({
      message,
      history,
    }),
  });
};


// ==========================================
// AI QUESTION REVIEW API (ADMIN)
// ==========================================

// Generate AI questions for a selected topic
export const generateAIQuestions = async (questionData) => {
  return await apiRequest("/admin/ai-questions/generate", {
    method: "POST",
    body: JSON.stringify(questionData),
  });
};

// Get AI-generated questions for review
export const getAIQuestionsForReview = async (
  status = "pending",
  page = 1,
  limit = 10
) => {
  const params = new URLSearchParams({
    status,
    page: String(page),
    limit: String(limit),
  });

  return await apiRequest(
    `/admin/ai-questions/review?${params.toString()}`
  );
};

// Approve and publish an AI-generated question
export const approveAIQuestion = async (questionId) => {
  return await apiRequest(
    `/admin/ai-questions/${questionId}/approve`,
    {
      method: "PATCH",
    }
  );
};

// Reject an AI-generated question
export const rejectAIQuestion = async (questionId, feedback = "") => {
  return await apiRequest(
    `/admin/ai-questions/${questionId}/reject`,
    {
      method: "PATCH",
      body: JSON.stringify({ feedback }),
    }
  );
};

// Get detailed admin analytics
export const getAdminAnalytics = async () => {
  return await apiRequest("/admin/analytics");
};

// ========================================
// ADMIN SETTINGS API
// ========================================

// Get admin profile
export const getAdminProfile = async () => {
  return await apiRequest("/admin/settings/profile");
};

// Update admin profile
export const updateAdminProfile = async (profileData) => {
  return await apiRequest("/admin/settings/profile", {
    method: "PATCH",
    body: JSON.stringify(profileData),
  });
};

// Change admin password
export const changeAdminPassword = async (passwordData) => {
  return await apiRequest("/admin/settings/password", {
    method: "PATCH",
    body: JSON.stringify(passwordData),
  });
};


 
// ========================================
// ADMIN EXAM MANAGEMENT API
// ========================================

// Get all exams
export const getAllExams = async () => {
  return await apiRequest("/admin/exams");
};

// Get exam statistics
export const getExamStatistics = async () => {
  return await apiRequest("/admin/exams/statistics");
};

// Create an exam
export const createExam = async (examData) => {
  return await apiRequest("/admin/exams", {
    method: "POST",
    body: JSON.stringify(examData),
  });
};

// Update an exam
export const updateExam = async (examId, examData) => {
  return await apiRequest(`/admin/exams/${examId}`, {
    method: "PUT",
    body: JSON.stringify(examData),
  });
};

// Publish an exam
export const publishExam = async (examId) => {
  return await apiRequest(`/admin/exams/${examId}/publish`, {
    method: "PATCH",
  });
};

// Archive an exam
export const archiveExam = async (examId) => {
  return await apiRequest(`/admin/exams/${examId}/archive`, {
    method: "PATCH",
  });
};

// Restore an archived exam
export const restoreExam = async (examId) => {
  return await apiRequest(`/admin/exams/${examId}/restore`, {
    method: "PATCH",
  });
};

// Activate or deactivate an exam
export const toggleExamStatus = async (examId) => {
  return await apiRequest(`/admin/exams/${examId}/status`, {
    method: "PATCH",
  });
};

// Permanently delete an exam
export const permanentlyDeleteExam = async (examId) => {
  return await apiRequest(`/admin/exams/${examId}/permanent`, {
    method: "DELETE",
  });
};

// Get all student exam attempts
export const getAllExamAttempts = async () => {
  return await apiRequest("/admin/exams/attempts");
};

// Get details of one student exam attempt
export const getExamAttemptDetails = async (attemptId) => {
  return await apiRequest(`/admin/exams/attempts/${attemptId}`);
};

// Get published exams available to students
export const getPublishedExams = async () => {
  return apiRequest("/questions/exams/published");
};

// Change student password
export const changeStudentPassword = async (passwordData) => {
  return await apiRequest("/auth/change-password", {
    method: "PUT",
    body: JSON.stringify(passwordData),
  });
};

// ========================================
// FORGOT PASSWORD
// ========================================

export const forgotPassword = async (email) => {
  return await apiRequest("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
};

// ========================================
// RESET PASSWORD
// ========================================

export const resetPassword = async (token, password, confirmPassword) => {
  return await apiRequest(`/auth/reset-password/${token}`, {
    method: "POST",
    body: JSON.stringify({
      password,
      confirmPassword,
    }),
  });
};

// Verify student email address
export const verifyEmail = async (token) => {
  return await apiRequest(`/auth/verify-email/${token}`);
};

// Resend student email verification link
export const resendVerificationEmail = async (email) => {
  return await apiRequest("/auth/resend-verification", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
};
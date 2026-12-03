import express from "express";

import { getAdminStatistics } from "../controllers/adminController.js";

import {
  getAllStudents,
  updateStudentStatus,
} from "../controllers/adminStudentController.js";

import {
  getAdminProfile,
  updateAdminProfile,
  changeAdminPassword,
} from "../controllers/adminSettingsController.js";

import {
  createExam,
  getAllExams,
  updateExam,
  publishExam,
  archiveExam,
  restoreExam,
  toggleExamStatus,
  getExamStatistics,
  getAllExamAttempts,
  getExamAttemptDetails,
  permanentlyDeleteExam,
} from "../controllers/adminExamController.js";


import {
  getModules,
  createModule,
  updateModule,
  deleteModule,
  restoreModule,
  assignTopicToModule,
} from "../controllers/moduleController.js";
import { uploadDocument } from "../middleware/uploadMiddleware.js";

import {
  generateAIQuestions,
  getAIQuestionsForReview,
  approveAIQuestion,
  rejectAIQuestion
} from "../controllers/aiQuestionReviewController.js";

import {
  createLearningMaterial,
  getAllLearningMaterials,
  updateLearningMaterial,
  publishLearningMaterial,
  archiveLearningMaterial,
  restoreLearningMaterial,
  uploadLearningMaterialDocument,
} from "../controllers/learningMaterialController.js";

import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { getAdminAnalytics } from "../controllers/adminAnalyticsController.js";

import {
  createQuestion,
  getAllQuestions,
  updateQuestion,
  deleteQuestion,
  publishQuestion,
  restoreQuestion,
  bulkPublishQuestions,
  bulkArchiveQuestions,
  bulkRestoreQuestions,
  permanentlyDeleteQuestion,
  bulkPermanentlyDeleteQuestions,
} from "../controllers/questionController.js";

import {
  createQuestionSchema,
  updateQuestionSchema,
  bulkQuestionSchema,
  createTopicSchema,
  updateTopicSchema,
  addLearningOutcomeSchema,
  updateLearningOutcomeSchema,
  learningOutcomeParamsSchema,
  topicParamsSchema,
  subtopicSchema,
  createModuleSchema,
  updateModuleSchema,
  moduleParamsSchema,
  subjectParamsSchema,
  assignTopicModuleSchema,
  createLearningMaterialSchema,
  updateLearningMaterialSchema,
  learningMaterialParamsSchema,
} from "../utils/validation.js";

import { validate } from "../middleware/validateMiddleware.js";

import {
  getCurriculum,
  createTopic,
  updateTopic,
  deleteTopic,
  restoreTopic,
  addSubtopic,
  updateSubtopic,
  deleteSubtopic,
  addLearningOutcome,
  updateLearningOutcome,
  deleteLearningOutcome,
} from "../controllers/curriculumController.js";

const router = express.Router();

// ==========================================
// ADMIN DASHBOARD
// ==========================================

// Get admin dashboard statistics
router.get("/statistics", protect, adminOnly, getAdminStatistics);
// Get detailed platform analytics
router.get("/analytics", protect, adminOnly, getAdminAnalytics);

// ADMIN SETTINGS
router.get("/settings/profile", protect, adminOnly, getAdminProfile);

router.patch(
  "/settings/profile",
  protect,
  adminOnly,
  updateAdminProfile
);

// Change admin password
router.patch(
  "/settings/password",
  protect,
  adminOnly,
  changeAdminPassword
);

// Admin dashboard test endpoint
router.get("/dashboard", protect, adminOnly, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to the CS ExitPrep Admin Dashboard!",
    admin: {
      id: req.user._id,
      fullName: req.user.fullName,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

// ==========================================
// CURRICULUM MANAGEMENT
// ==========================================

// Get complete curriculum
router.get("/curriculum", protect, adminOnly, getCurriculum);

// ==========================================
// MODULE MANAGEMENT
// ==========================================

// Get modules belonging to a subject
router.get(
  "/subjects/:subjectId/modules",
  protect,
  adminOnly,
  validate(subjectParamsSchema, "params"),
  getModules,
);

// Create a module
router.post(
  "/modules",
  protect,
  adminOnly,
  validate(createModuleSchema),
  createModule,
);

// Update a module
router.put(
  "/modules/:id",
  protect,
  adminOnly,
  validate(moduleParamsSchema, "params"),
  validate(updateModuleSchema),
  updateModule,
);

// Archive a module
router.delete(
  "/modules/:id",
  protect,
  adminOnly,
  validate(moduleParamsSchema, "params"),
  deleteModule,
);

// Restore an archived module
router.patch(
  "/modules/:id/restore",
  protect,
  adminOnly,
  validate(moduleParamsSchema, "params"),
  restoreModule,
);

// ==========================================
// AI QUESTION REVIEW
// ==========================================

router.post(
  "/ai-questions/generate",
  protect,
  adminOnly,
  generateAIQuestions
);

router.get(
  "/ai-questions/review",
  protect,
  adminOnly,
  getAIQuestionsForReview
);

router.patch(
  "/ai-questions/:id/approve",
  protect,
  adminOnly,
  approveAIQuestion
);

router.patch(
  "/ai-questions/:id/reject",
  protect,
  adminOnly,
  rejectAIQuestion
);

// Create a new curriculum topic
router.post(
  "/topics",
  protect,
  adminOnly,
  validate(createTopicSchema),
  createTopic,
);

// Update an existing curriculum topic
router.put(
  "/topics/:id",
  protect,
  adminOnly,
  validate(topicParamsSchema, "params"),
  validate(updateTopicSchema),
  updateTopic,
);

// Assign or remove a topic from a module
router.patch(
  "/topics/:id/module",
  protect,
  adminOnly,
  validate(topicParamsSchema, "params"),
  validate(assignTopicModuleSchema),
  assignTopicToModule,
);

// ========================================
// LEARNING MATERIAL MANAGEMENT
// ========================================

// Create learning material
router.post(
  "/learning-materials",
  protect,
  adminOnly,
  validate(createLearningMaterialSchema),
  createLearningMaterial,
);

// Get all learning materials
router.get("/learning-materials", protect, adminOnly, getAllLearningMaterials);

// Update learning material
router.put(
  "/learning-materials/:id",
  protect,
  adminOnly,
  validate(learningMaterialParamsSchema, "params"),
  validate(updateLearningMaterialSchema),
  updateLearningMaterial,
);

// Upload a PDF, DOC, or DOCX learning material
router.post(
  "/learning-materials/upload",
  protect,
  adminOnly,
  uploadDocument,
  uploadLearningMaterialDocument,
);

// Publish learning material
router.patch(
  "/learning-materials/:id/publish",
  protect,
  adminOnly,
  validate(learningMaterialParamsSchema, "params"),
  publishLearningMaterial,
);

// Archive learning material
router.patch(
  "/learning-materials/:id/archive",
  protect,
  adminOnly,
  validate(learningMaterialParamsSchema, "params"),
  archiveLearningMaterial,
);

// Restore learning material
router.patch(
  "/learning-materials/:id/restore",
  protect,
  adminOnly,
  validate(learningMaterialParamsSchema, "params"),
  restoreLearningMaterial,
);

// Archive a curriculum topic
router.delete(
  "/topics/:id",
  protect,
  adminOnly,
  validate(topicParamsSchema, "params"),
  deleteTopic,
);
// Restore an archived curriculum topic
router.patch(
  "/topics/:id/restore",
  protect,
  adminOnly,
  validate(topicParamsSchema, "params"),
  restoreTopic,
);
// Add a subtopic
router.post(
  "/topics/:id/subtopics",
  protect,
  adminOnly,
  validate(topicParamsSchema, "params"),
  validate(subtopicSchema),
  addSubtopic,
);

// Update an existing subtopic
router.put(
  "/topics/:id/subtopics/:index",
  protect,
  adminOnly,
  validate(learningOutcomeParamsSchema, "params"),
  validate(subtopicSchema),
  updateSubtopic,
);
// Delete a subtopic
router.delete(
  "/topics/:id/subtopics/:index",
  protect,
  adminOnly,
  validate(learningOutcomeParamsSchema, "params"),
  deleteSubtopic,
);
// Add a learning outcome to a topic
router.post(
  "/topics/:id/learning-outcomes",
  protect,
  adminOnly,
  validate(learningOutcomeParamsSchema.pick({ id: true }), "params"),
  validate(addLearningOutcomeSchema),
  addLearningOutcome,
);

router.put(
  "/topics/:id/learning-outcomes/:index",
  protect,
  adminOnly,
  validate(learningOutcomeParamsSchema, "params"),
  validate(updateLearningOutcomeSchema),
  updateLearningOutcome,
);

router.delete(
  "/topics/:id/learning-outcomes/:index",
  protect,
  adminOnly,
  validate(learningOutcomeParamsSchema, "params"),
  deleteLearningOutcome,
);

// ==========================================
// QUESTION MANAGEMENT
// ==========================================

// Create a new question
router.post(
  "/questions",
  protect,
  adminOnly,
  validate(createQuestionSchema),
  createQuestion,
);

// Get all questions
router.get("/questions", protect, adminOnly, getAllQuestions);

// Update a question
router.put(
  "/questions/:id",
  protect,
  adminOnly,
  validate(updateQuestionSchema),
  updateQuestion,
);

// Restore an archived question
router.patch("/questions/:id/restore", protect, adminOnly, restoreQuestion);

// Bulk publish selected questions
router.patch(
  "/questions/bulk-publish",
  protect,
  adminOnly,
  validate(bulkQuestionSchema),
  bulkPublishQuestions,
);

// Bulk archive selected questions
router.patch(
  "/questions/bulk-archive",
  protect,
  adminOnly,
  validate(bulkQuestionSchema),
  bulkArchiveQuestions,
);
// Bulk restore selected archived questions
router.patch(
  "/questions/bulk-restore",
  protect,
  adminOnly,
  validate(bulkQuestionSchema),
  bulkRestoreQuestions,
);

// Delete a question
// Permanently delete multiple archived questions
router.delete(
  "/questions/bulk-permanent",
  protect,
  adminOnly,
  bulkPermanentlyDeleteQuestions,
);

// Permanently delete an archived question
router.delete(
  "/questions/:id/permanent",
  protect,
  adminOnly,
  permanentlyDeleteQuestion,
);

// Delete (archive) a question
router.delete("/questions/:id", protect, adminOnly, deleteQuestion);

// Publish a question
router.patch("/questions/:id/publish", protect, adminOnly, publishQuestion);

// ==========================================
// STUDENT MANAGEMENT
// ==========================================

// Get all registered students
router.get("/students", protect, adminOnly, getAllStudents);

// Activate or deactivate a student account
router.patch("/students/:id/status", protect, adminOnly, updateStudentStatus);


 
// ==========================================
// ADMIN EXAM MANAGEMENT ROUTES
// ==========================================

// Exam statistics
router.get("/exams/statistics", protect, adminOnly, getExamStatistics);

// Create and view exams
router.post("/exams", protect, adminOnly, createExam);
router.get("/exams", protect, adminOnly, getAllExams);

// Update an exam
router.put("/exams/:id", protect, adminOnly, updateExam);

// Publish, archive, restore, activate/deactivate
router.patch("/exams/:id/publish", protect, adminOnly, publishExam);
router.patch("/exams/:id/archive", protect, adminOnly, archiveExam);
router.patch("/exams/:id/restore", protect, adminOnly, restoreExam);
router.patch("/exams/:id/status", protect, adminOnly, toggleExamStatus);

// Student exam attempts
router.get("/exams/attempts", protect, adminOnly, getAllExamAttempts);
router.get(
  "/exams/attempts/:id",
  protect,
  adminOnly,
  getExamAttemptDetails
);

// Permanently delete an exam
router.delete(
  "/exams/:id/permanent",
  protect,
  adminOnly,
  permanentlyDeleteExam
);

export default router;

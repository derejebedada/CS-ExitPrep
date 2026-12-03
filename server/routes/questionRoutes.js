import express from 'express'
import {
  submitAnswerSchema,
  submitMockExamSchema
} from '../utils/validation.js'
import { validate } from '../middleware/validateMiddleware.js'
import { getCurriculum } from '../controllers/curriculumController.js'

import {
  getPublishedQuestions,
  getPublishedExams,
  submitAnswer,
  startMockExam,
  submitMockExam,
  getMyAttempts,
  getMyStatistics,
  getTopicPerformance,
  getStudyRecommendations,
  getStudentDashboard,
  getStudentProfile
} from '../controllers/questionController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = express.Router()

// Get complete curriculum for logged-in students
router.get(
  '/curriculum',
  protect,
  getCurriculum
)

// Get published exams available to students
router.get(
  '/exams/published',
  protect,
  getPublishedExams
)

// Get published questions (logged-in students)
router.get(
  '/',
  protect,
  getPublishedQuestions
)
// Submit an answer with validation
router.post(
  '/:id/answer',
  protect,
  validate(submitAnswerSchema),
  submitAnswer
)

// Start a mock examination
router.post(
  '/mock-exam/start',
  protect,
  startMockExam
)


// Submit and grade a mock examination
router.post(
  '/mock-exam/submit',
  protect,
  validate(submitMockExamSchema),
  submitMockExam
)
// Get logged-in student's attempt history
router.get(
  '/my-attempts',
  protect,
  getMyAttempts
)
// Get logged-in student's performance statistics
router.get(
  '/my-statistics',
  protect,
  getMyStatistics
)
// Get student performance by topic
router.get(
  '/topic-performance',
  protect,
  getTopicPerformance
)
// Get personalized study recommendations
router.get(
  '/study-recommendations',
  protect,
  getStudyRecommendations
)
// Get student dashboard overview
router.get(
  '/dashboard',
  protect,
  getStudentDashboard
)
// Get student profile
router.get(
  '/profile',
  protect,
  getStudentProfile
)

export default router
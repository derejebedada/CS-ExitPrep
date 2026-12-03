
import express from 'express'

import { chatWithTutor } from '../controllers/aiTutorController.js'

import {
  protect,
  authorizeRoles,
} from '../middleware/authMiddleware.js'

const router = express.Router()

// Student AI Tutor chat endpoint
router.post(
  '/chat',
  protect,
  authorizeRoles('student'),
  chatWithTutor
)

export default router

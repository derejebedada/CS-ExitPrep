
import express from "express";

import {
  getPublishedMaterials,
  getMaterialsByModule,
  getMaterialsByTopic,
  getPublishedMaterialById,
  getMyMaterialProgress,
  markMaterialCompleted,
} from "../controllers/studentLearningMaterialController.js";

import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

import {
  moduleParamsSchema,
  topicParamsSchema,
  learningMaterialParamsSchema,
} from "../utils/validation.js";

import { validate } from "../middleware/validateMiddleware.js";

const router = express.Router();

// ========================================
// STUDENT LEARNING MATERIAL PROGRESS
// ========================================

// Get the logged-in student's progress
router.get(
  "/progress",
  protect,
  authorizeRoles("student"),
  getMyMaterialProgress
);

// Mark a published material as completed
router.post(
  "/progress/:id",
  protect,
  authorizeRoles("student"),
  validate(learningMaterialParamsSchema, "params"),
  markMaterialCompleted
);

// ========================================
// STUDENT LEARNING MATERIAL ROUTES
// ========================================

// Get all published learning materials
router.get(
  "/",
  protect,
  authorizeRoles("student"),
  getPublishedMaterials
);

// Get published materials by module
router.get(
  "/modules/:id",
  protect,
  authorizeRoles("student"),
  validate(moduleParamsSchema, "params"),
  getMaterialsByModule
);

// Get published materials by topic
router.get(
  "/topics/:id",
  protect,
  authorizeRoles("student"),
  validate(topicParamsSchema, "params"),
  getMaterialsByTopic
);

// Get one published learning material
router.get(
  "/:id",
  protect,
  authorizeRoles("student"),
  validate(learningMaterialParamsSchema, "params"),
  getPublishedMaterialById
);

export default router;

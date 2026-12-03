import mongoose from "mongoose";

import LearningMaterial from "../models/LearningMaterial.js";
import MaterialProgress from "../models/MaterialProgress.js";
import Module from "../models/Module.js";
import Topic from "../models/Topic.js";
// ========================================
// GET ALL PUBLISHED LEARNING MATERIALS
// ========================================

export const getPublishedMaterials = async (req, res, next) => {
  try {
    const { subjectId, moduleId, topicId, search } = req.query;

    const filter = {
      status: "published",
    };

    if (subjectId) {
      if (!mongoose.Types.ObjectId.isValid(subjectId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid subject ID.",
        });
      }

      filter.subject = subjectId;
    }

    if (moduleId) {
      if (!mongoose.Types.ObjectId.isValid(moduleId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid module ID.",
        });
      }

      filter.module = moduleId;
    }

    if (topicId) {
      if (!mongoose.Types.ObjectId.isValid(topicId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid topic ID.",
        });
      }

      filter.topic = topicId;
    }

    if (search?.trim()) {
      const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { summary: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const materials = await LearningMaterial.find(filter)
      .populate("theme", "name")
      .populate("subject", "name")
      .populate("module", "title")
      .populate("topic", "title")
      .sort({ order: 1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      totalMaterials: materials.length,
      materials,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// GET PUBLISHED MATERIALS BY MODULE
// ========================================

export const getMaterialsByModule = async (req, res, next) => {
  try {
    const { id: moduleId } = req.params;

    const module = await Module.findOne({
      _id: moduleId,
      isActive: true,
    });

    if (!module) {
      return res.status(404).json({
        success: false,
        message: "Module not found or inactive.",
      });
    }

    const materials = await LearningMaterial.find({
      module: module._id,
      status: "published",
    })
      .populate("theme", "name")
      .populate("subject", "name")
      .populate("module", "title")
      .populate("topic", "title")
      .sort({ order: 1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      module: {
        id: module._id,
        title: module.title,
        description: module.description,
      },
      totalMaterials: materials.length,
      materials,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// GET PUBLISHED MATERIALS BY TOPIC
// ========================================

export const getMaterialsByTopic = async (req, res, next) => {
  try {
    const { id: topicId } = req.params;

    const topic = await Topic.findOne({
      _id: topicId,
      isActive: true,
    });

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found or inactive.",
      });
    }

    const materials = await LearningMaterial.find({
      topic: topic._id,
      status: "published",
    })
      .populate("theme", "name")
      .populate("subject", "name")
      .populate("module", "title")
      .populate("topic", "title")
      .sort({ order: 1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      topic: {
        id: topic._id,
        title: topic.title,
        description: topic.description,
      },
      totalMaterials: materials.length,
      materials,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// GET ONE PUBLISHED LEARNING MATERIAL
// ========================================

export const getPublishedMaterialById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const material = await LearningMaterial.findOne({
      _id: id,
      status: "published",
    })
      .populate("theme", "name")
      .populate("subject", "name")
      .populate("module", "title")
      .populate("topic", "title");

    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Published learning material not found.",
      });
    }

    return res.status(200).json({
      success: true,
      material,
    });
  } catch (error) {
    next(error);
  }
};

/* ========================================
   GET MY LEARNING MATERIAL PROGRESS
======================================== */

export const getMyMaterialProgress = async (req, res, next) => {
  try {
    const studentId = req.user._id;

    const progressRecords = await MaterialProgress.find({
      student: studentId,
    })
      .populate("material", "title summary topic status")
      .sort({ updatedAt: -1 });

    // Count completed materials
    const completedCount = progressRecords.filter(
      (record) => record.isCompleted,
    ).length;

    return res.status(200).json({
      success: true,
      totalRecords: progressRecords.length,
      completedCount,
      progress: progressRecords,
    });
  } catch (error) {
    next(error);
  }
};

/* ========================================
   MARK LEARNING MATERIAL AS COMPLETED
======================================== */

export const markMaterialCompleted = async (req, res, next) => {
  try {
    const studentId = req.user._id;
    const { id: materialId } = req.params;

    // Find only published learning materials
    const material = await LearningMaterial.findOne({
      _id: materialId,
      status: "published",
    });

    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Published learning material not found.",
      });
    }

    // Create or update this student's progress record
    const progress = await MaterialProgress.findOneAndUpdate(
      {
        student: studentId,
        material: material._id,
      },
      {
        $set: {
          isCompleted: true,
          completedAt: new Date(),
        },
      },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );

    return res.status(200).json({
      success: true,
      message: "Learning material marked as completed.",
      progress,
    });
  } catch (error) {
    next(error);
  }
};

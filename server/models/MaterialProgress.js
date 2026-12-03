
import mongoose from "mongoose";

const materialProgressSchema = new mongoose.Schema(
  {
    // Student who is reading the material
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Learning material being tracked
    material: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LearningMaterial",
      required: true,
    },

    // Whether the student completed this material
    isCompleted: {
      type: Boolean,
      default: false,
    },

    // When the student completed the material
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// One progress record per student per material
materialProgressSchema.index(
  { student: 1, material: 1 },
  { unique: true },
);

// Find a student's progress efficiently
materialProgressSchema.index({ student: 1, updatedAt: -1 });

const MaterialProgress = mongoose.model(
  "MaterialProgress",
  materialProgressSchema,
);

export default MaterialProgress;

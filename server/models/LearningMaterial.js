import mongoose from "mongoose";

const learningMaterialSchema = new mongoose.Schema(
  {
    theme: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Theme",
      required: true,
    },

    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
    },

    // Optional until existing topics are organized into modules.
    module: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Module",
      default: null,
    },

    topic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Topic",
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 200,
    },

    summary: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },

    // Existing Markdown learning content.
    // Optional because a material can contain an uploaded document.
    content: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000000,
    },

    // Uploaded learning document.
    file: {
      url: {
        type: String,
        default: "",
        trim: true,
      },

      publicId: {
        type: String,
        default: "",
        trim: true,
      },

      originalName: {
        type: String,
        default: "",
        trim: true,
      },

      format: {
        type: String,
        enum: ["pdf", "doc", "docx", ""],
        default: "",
      },

      mimeType: {
        type: String,
        default: "",
        trim: true,
      },

      size: {
        type: Number,
        default: 0,
        min: 0,
      },

      storageProvider: {
        type: String,
        default: "",
        trim: true,
      },
    },

    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      required: true,
    },

    order: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Material order must be a whole number.",
      },
    },
  },
  {
    timestamps: true,
  }
);

// Retrieve materials belonging to a topic.
learningMaterialSchema.index({
  topic: 1,
  status: 1,
  order: 1,
});

// Retrieve materials belonging to a subject.
learningMaterialSchema.index({
  subject: 1,
  status: 1,
});

// Retrieve materials belonging to a module.
learningMaterialSchema.index({
  module: 1,
  status: 1,
  order: 1,
});

const LearningMaterial = mongoose.model(
  "LearningMaterial",
  learningMaterialSchema
);

export default LearningMaterial;

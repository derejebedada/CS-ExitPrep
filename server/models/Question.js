import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    // Question content
    questionText: {
      type: String,
      required: true,
      trim: true,
    },

    // Four answer choices
    options: {
      type: [
        {
          type: String,
          required: true,
          trim: true,
        },
      ],
      validate: {
        validator: (options) => options.length === 4,
        message: "A question must have exactly four options.",
      },
    },

    // Correct answer position: 0, 1, 2, or 3
    correctAnswer: {
      type: Number,
      required: true,
      min: 0,
      max: 3,
    },

    // Explanation of the answer
    explanation: {
      type: String,
      default: "",
    },

    // =====================================
    // EXISTING TEXT FIELDS
    // Keep these temporarily for compatibility
    // with the current admin and practice system.
    // =====================================

    subject: {
      type: String,
      required: true,
      trim: true,
    },

    topic: {
      type: String,
      required: true,
      trim: true,
    },

    // =====================================
    // NEW CURRICULUM REFERENCES
    // These will be connected to real MongoDB documents.
    // =====================================

    themeRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Theme",
      default: null,
    },

    subjectRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      default: null,
    },

    topicRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Topic",
      default: null,
    },

    // Question difficulty
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },

    // Publication status
    status: {
      type: String,
      enum: ["draft", "pending_review", "published", "archived"],
      default: "draft",
    },

    // Question creator
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // AI Question Review fields
    source: {
      type: String,
      enum: ["manual", "ai"],
      default: "manual",
      index: true,
    },
    reviewStatus: {
      type: String,
      enum: ["not_required", "pending", "approved", "rejected"],
      default: "not_required",
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewFeedback: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

// =====================================
// DATABASE INDEXES
// =====================================

// Existing indexes
questionSchema.index({ subject: 1, topic: 1 });
questionSchema.index({ status: 1, difficulty: 1 });

// New curriculum indexes
questionSchema.index({
  themeRef: 1,
  topicRef: 1,
  status: 1,
});

questionSchema.index({
  subjectRef: 1,
  status: 1,
});

const Question = mongoose.model("Question", questionSchema);

export default Question;

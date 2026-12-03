import mongoose from "mongoose";

const attemptSchema = new mongoose.Schema(
  {
    // Student who answered
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Question being answered
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Question",
      required: true,
    },

    // Student's selected option (null means unanswered)
    selectedAnswer: {
      type: Number,
      default: null,
      min: 0,
      max: 3,
      validate: {
        validator: (value) =>
          value === null ||
          (Number.isInteger(value) && value >= 0 && value <= 3),
        message: "Selected answer must be between 0 and 3, or null.",
      },
    },

    // Whether the answer was correct
    isCorrect: {
      type: Boolean,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// Find a student's attempts efficiently
attemptSchema.index({ student: 1, createdAt: -1 });

const Attempt = mongoose.model("Attempt", attemptSchema);

export default Attempt;

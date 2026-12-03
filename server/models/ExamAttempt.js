
import mongoose from 'mongoose'

// ==========================================
// 1. ANSWER SUB-SCHEMA
// ==========================================

const answerSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true
    },

    // Order of options displayed to the student
    optionOrder: {
      type: [String],
      required: true
    },

    // Original option label selected by the student
    selectedOption: {
      type: String,
      default: null
    },

    // Filled by the server when the exam is submitted
    isCorrect: {
      type: Boolean,
      default: null
    },

    // Student can mark a question for later review
    flagged: {
      type: Boolean,
      default: false
    },

    answeredAt: {
      type: Date,
      default: null
    },

    // Snapshot preserves the original question information
    snapshot: {
      topic: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Topic',
        required: true
      },

      theme: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Theme',
        required: true
      },

      difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard'],
        required: true
      },

      correctOption: {
        type: String,
        required: true
      }
    }
  },
  { _id: false }
)

// ==========================================
// 2. THEME PERFORMANCE SUB-SCHEMA
// ==========================================

const themeBreakdownSchema = new mongoose.Schema(
  {
    theme: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Theme',
      required: true
    },

    correct: {
      type: Number,
      default: 0,
      min: 0
    },

    total: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { _id: false }
)

// ==========================================
// 3. TOPIC PERFORMANCE SUB-SCHEMA
// ==========================================

const topicBreakdownSchema = new mongoose.Schema(
  {
    topic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      required: true
    },

    correct: {
      type: Number,
      default: 0,
      min: 0
    },

    total: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { _id: false }
)

// ==========================================
// 4. MAIN EXAM ATTEMPT SCHEMA
// ==========================================

const examAttemptSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: true
    },

    type: {
      type: String,
      enum: ['diagnostic', 'mock'],
      required: true
    },

    status: {
      type: String,
      enum: [
        'in_progress',
        'submitted',
        'auto_submitted',
        'abandoned'
      ],
      default: 'in_progress',
      required: true
    },

    startedAt: {
      type: Date,
      default: Date.now,
      required: true
    },

    // The server must calculate and set this value
    expiresAt: {
      type: Date,
      required: true
    },

    submittedAt: {
      type: Date,
      default: null
    },

    answers: {
      type: [answerSchema],
      default: []
    },

    totalQuestions: {
      type: Number,
      required: true,
      min: 1
    },

    correctCount: {
      type: Number,
      default: 0,
      min: 0
    },

    incorrectCount: {
      type: Number,
      default: 0,
      min: 0
    },

    unansweredCount: {
      type: Number,
      default: 0,
      min: 0
    },

    scorePercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },

    passed: {
      type: Boolean,
      default: null
    },

    durationSeconds: {
      type: Number,
      default: 0,
      min: 0
    },

    themeBreakdown: {
      type: [themeBreakdownSchema],
      default: []
    },

    topicBreakdown: {
      type: [topicBreakdownSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
)

// ==========================================
// 5. DATABASE INDEXES
// ==========================================

// Find a student's attempts by date
examAttemptSchema.index({ user: 1, startedAt: -1 })

// Find attempts by student and status
examAttemptSchema.index({ user: 1, status: 1 })

// Find expired attempts that need auto-submission
examAttemptSchema.index({ status: 1, expiresAt: 1 })

// Prevent multiple active attempts of the same type
examAttemptSchema.index(
  { user: 1, type: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: 'in_progress'
    }
  }
)

// ==========================================
// 6. CREATE MODEL
// ==========================================

const ExamAttempt = mongoose.model(
  'ExamAttempt',
  examAttemptSchema
)

export default ExamAttempt

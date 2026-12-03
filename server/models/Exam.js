
import mongoose from 'mongoose'

// ==========================================
// 1. DIFFICULTY MIX SUB-SCHEMA
// ==========================================

const difficultyMixSchema = new mongoose.Schema(
  {
    easy: {
      type: Number,
      default: 30,
      min: 0,
      max: 100
    },

    medium: {
      type: Number,
      default: 50,
      min: 0,
      max: 100
    },

    hard: {
      type: Number,
      default: 20,
      min: 0,
      max: 100
    }
  },
  { _id: false }
)

// ==========================================
// 2. BLUEPRINT SUB-SCHEMA
// ==========================================

const blueprintSchema = new mongoose.Schema(
  {
    theme: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Theme',
      required: true
    },

    percent: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    }
  },
  { _id: false }
)

// ==========================================
// 3. MAIN EXAM SCHEMA
// ==========================================

const examSchema = new mongoose.Schema(
  {
    // Exam title
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150
    },

    // Exam description
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000
    },

    // Exam category
    type: {
      type: String,
      enum: ['diagnostic', 'mock'],
      required: true,
      default: 'mock'
    },

    // Total number of questions
    totalQuestions: {
      type: Number,
      required: true,
      default: function () {
        return this.type === 'diagnostic' ? 30 : 100
      },
      min: 5,
      max: 200
    },

    // Exam duration in minutes
    durationMinutes: {
      type: Number,
      required: true,
      min: 5,
      max: 360
    },

    // Passing score
    passMarkPercent: {
      type: Number,
      default: null,
      min: 0,
      max: 100
    },

    // Theme-based question distribution
    blueprint: {
      type: [blueprintSchema],
      required: true,
      default: []
    },

    // Easy, medium, and hard question distribution
    difficultyMix: {
      type: difficultyMixSchema,
      default: () => ({})
    },

    // Randomize question order
    shuffleQuestions: {
      type: Boolean,
      required: true,
      default: true
    },

    // Randomize answer option order
    shuffleOptions: {
      type: Boolean,
      required: true,
      default: true
    },

    // Exam publication lifecycle
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'draft',
      index: true
    },

    // Existing activation control
    isActive: {
      type: Boolean,
      required: true,
      default: true
    },

    // Admin who created this exam
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true
  }
)

// ==========================================
// 4. DATABASE INDEXES
// ==========================================

examSchema.index({ type: 1, isActive: 1 })
examSchema.index({ status: 1, createdAt: -1 })
examSchema.index({ type: 1, status: 1 })

// ==========================================
// 5. CREATE MODEL
// ==========================================

const Exam = mongoose.model('Exam', examSchema)

export default Exam

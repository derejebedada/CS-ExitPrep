
import mongoose from 'mongoose'

const examSessionSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    // The admin-created exam definition, if applicable
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      default: null
    },

    examType: {
      type: String,
      enum: ['full', 'quick', 'subject', 'diagnostic', 'mock'],
      required: true
    },

    subject: {
      type: String,
      default: null
    },

    questions: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true
    }],

    startedAt: {
      type: Date,
      required: true
    },

    expiresAt: {
      type: Date,
      required: true
    },

    status: {
      type: String,
      enum: ['in_progress', 'submitted', 'expired'],
      default: 'in_progress'
    },

    submittedAt: {
      type: Date,
      default: null
    },

    result: {
      totalQuestions: Number,
      correctAnswers: Number,
      incorrectAnswers: Number,
      accuracy: Number
    }
  },
  {
    timestamps: true
  }
)

examSessionSchema.index({
  student: 1,
  createdAt: -1
})

const ExamSession = mongoose.model(
  'ExamSession',
  examSessionSchema
)

export default ExamSession
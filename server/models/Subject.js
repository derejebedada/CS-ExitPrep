
import mongoose from 'mongoose'

const subjectSchema = new mongoose.Schema(
  {
    theme: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Theme',
      required: true
    },

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 150
    },

    code: {
      type: String,
      trim: true,
      uppercase: true
    },

    description: {
      type: String,
      default: '',
      maxlength: 1000
    },

    weight: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },

    order: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Subject order must be a whole number.'
      }
    },

    isActive: {
      type: Boolean,
      required: true,
      default: true
    }
  },
  {
    timestamps: true
  }
)

// A subject name must be unique inside its theme.
subjectSchema.index(
  { theme: 1, name: 1 },
  { unique: true }
)

// List subjects in their correct order.
subjectSchema.index({ theme: 1, order: 1 })

// Subject codes must be unique when provided.
subjectSchema.index(
  { code: 1 },
  {
    unique: true,
    sparse: true
  }
)

const Subject = mongoose.model('Subject', subjectSchema)

export default Subject

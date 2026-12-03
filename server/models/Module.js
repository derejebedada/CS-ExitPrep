
import mongoose from 'mongoose'

const moduleSchema = new mongoose.Schema(
  {
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true
    },

    theme: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Theme',
      required: true
    },

    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 200
    },

    description: {
      type: String,
      default: '',
      maxlength: 2000
    },

    order: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Module order must be a whole number.'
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

// List modules in their correct subject order.
moduleSchema.index({ subject: 1, order: 1 })

// Prevent duplicate module titles inside the same subject.
moduleSchema.index(
  { subject: 1, title: 1 },
  { unique: true }
)

// Find modules belonging to a theme.
moduleSchema.index({ theme: 1 })

const Module = mongoose.model('Module', moduleSchema)

export default Module


import mongoose from 'mongoose'

const themeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 150,
      unique: true
    },

    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true
    },

    description: {
      type: String,
      default: '',
      maxlength: 1000
    },

    weight: {
      type: Number,
      required: true,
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
        message: 'Theme order must be a whole number.'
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

// Database indexes
themeSchema.index({ order: 1 })

const Theme = mongoose.model('Theme', themeSchema)

export default Theme

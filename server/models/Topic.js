
import mongoose from 'mongoose'

// Subtopics inside a topic
const subtopicSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200
    },

    order: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Subtopic order must be a whole number.'
      }
    }
  },
  {
    _id: false
  }
)

const topicSchema = new mongoose.Schema(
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

    // Optional module assignment.
    // Existing topics remain valid without a module.
    module: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Module',
      default: null
    },

    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 200
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: [
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        'Slug must contain lowercase letters, numbers, and hyphens only.'
      ]
    },

    description: {
      type: String,
      default: '',
      maxlength: 2000
    },

    subtopics: {
      type: [subtopicSchema],
      default: [],
      validate: {
        validator: (items) => items.length <= 30,
        message: 'A topic cannot have more than 30 subtopics.'
      }
    },

    learningOutcomes: {
      type: [{
        type: String,
        trim: true,
        minlength: 5,
        maxlength: 300
      }],
      default: []
    },

    order: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Topic order must be a whole number.'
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

// List topics in subject order.
topicSchema.index({ subject: 1, order: 1 })

// Find topics belonging to a theme.
topicSchema.index({ theme: 1 })

// Find topics belonging to a module.
topicSchema.index({ module: 1, order: 1 })

// A slug must be unique inside its subject.
topicSchema.index(
  { subject: 1, slug: 1 },
  { unique: true }
)

const Topic = mongoose.model('Topic', topicSchema)

export default Topic

import mongoose from 'mongoose'

// Define User structure
const userSchema = new mongoose.Schema({

  // User's full name
  fullName: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 80
  },

  // User's email
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },

  // Hashed password
  passwordHash: {
    type: String,
    required: true,
    select: false
  },

  // User role
  role: {
    type: String,
    enum: ['student', 'admin'],
    default: 'student'
  },

  // University information
  university: {
    type: String,
    default: '',
    maxlength: 120
  },

  // Student identification
    studentId: {
    type: String,
    default: '',
    maxlength: 40
  },

  graduationYear: {
    type: Number,
    min: 2020,
    max: 2100,
    default: null
  },

  // Target examination date
  targetExamDate: {
    type: Date,
    default: null
  },

  // Daily study time in minutes
  dailyStudyMinutes: {
    type: Number,
    default: 60,
    min: 15,
    max: 600
  },

  // Student's preferred learning mode
learningMode: {
  type: String,
  enum: ['practice', 'reading', 'exam'],
  default: 'practice'
},

  // Has the student completed a diagnostic exam?
  diagnosticCompleted: {
    type: Boolean,
    default: false
  },

  // Student readiness score
  readinessScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },

  // Account status
  isActive: {
    type: Boolean,
    default: true
  },

// Existing accounts remain verified by default.
emailVerified: {
  type: Boolean,
  default: true
},

  // Login activity
  lastLoginAt: {
    type: Date,
    default: null
  },

    lastActiveAt: {
    type: Date,
    default: null
  },

  // Failed admin login attempts
  failedLoginAttempts: {
    type: Number,
    default: 0,
    min: 0
  },

  // Temporary admin login lock expiration
  loginLockUntil: {
    type: Date,
    default: null
  }

}, {
  timestamps: true
})

// Database indexes
userSchema.index({ role: 1, isActive: 1 })
userSchema.index({ lastActiveAt: -1 })

// Create User model
const User = mongoose.model('User', userSchema)
export default User
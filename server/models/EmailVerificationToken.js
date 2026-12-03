
import mongoose from 'mongoose'

const emailVerificationTokenSchema = new mongoose.Schema(
  {
    // The user who needs to verify their email
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Store only the hashed token, never the original token
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },

    // Verification link expires after 24 hours
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  }
)

// Automatically remove expired verification tokens
emailVerificationTokenSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
)

const EmailVerificationToken = mongoose.model(
  'EmailVerificationToken',
  emailVerificationTokenSchema
)

export default EmailVerificationToken

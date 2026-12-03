
import User from '../models/User.js'
import Question from '../models/Question.js'
import Attempt from '../models/Attempt.js'

// Get admin dashboard statistics
export const getAdminStatistics = async (req, res, next) => {
  try {
    // Run all database counts together
    const [
      totalStudents,
      totalQuestions,
      publishedQuestions,
      pendingQuestions,
      totalAttempts
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),

      Question.countDocuments({
        status: { $ne: 'archived' }
      }),

      Question.countDocuments({
        status: 'published'
      }),

      Question.countDocuments({
        status: 'pending_review'
      }),

      Attempt.countDocuments()
    ])

    // Send statistics to admin
    res.status(200).json({
      success: true,
      statistics: {
        totalStudents,
        totalQuestions,
        publishedQuestions,
        pendingQuestions,
        totalAttempts
      }
    })

  } catch (error) {
    next(error)
  }
}

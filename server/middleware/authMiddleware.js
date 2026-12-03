
import jwt from 'jsonwebtoken'
import User from '../models/User.js'

// Protect routes from unauthorized users
export const protect = async (req, res, next) => {
  try {
    // Get JWT from browser cookie
    const token = req.cookies?.token

    // Check whether token exists
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. Please log in.'
      })
    }

    // Verify JWT
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    )

    // Find the user in MongoDB
    const user = await User.findById(decoded.id)

    // Check whether user exists and is active
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'User not found or account inactive.'
      })
    }

    // Attach user information to request
    req.user = user

    // Continue to the requested route
    next()

  } catch (error) {
    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'TokenExpiredError'
    ) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired authentication token.'
      })
    }

    next(error)
  }
}

// Check whether the user has an allowed role
export const authorizeRoles = (...roles) => {
  return (req, res, next) => {

    // Check whether the user's role is allowed
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource.'
      })
    }

    // User has permission
    next()
  }
}

// Allow only administrators
export const adminOnly = (req, res, next) => {

  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Admin access required.'
    })
  }

  next()
}
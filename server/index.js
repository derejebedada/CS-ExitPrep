import dotenv from 'dotenv'
import helmet from 'helmet'
import express from 'express'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import cookieParser from 'cookie-parser'
import { errorHandler } from './middleware/errorMiddleware.js'
import { notFound } from './middleware/notFoundMiddleware.js'
import healthRoutes from './routes/healthRoutes.js'
import authRoutes from './routes/authRoutes.js'
import { connectDB } from './config/database.js'
import adminRoutes from './routes/adminRoutes.js'
import questionRoutes from './routes/questionRoutes.js'
import learningMaterialRoutes from './routes/learningMaterialRoutes.js'
import aiTutorRoutes from './routes/aiTutorRoutes.js'

// Load environment variables
dotenv.config()
// API rate limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  message: {
    success: false,
    message: 'Too many requests. Please try again later.'
  }
})

// Create Express application
const app = express()

// Security middleware
app.use(helmet())

// CORS configuration
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true
}))

// Cookie middleware
app.use(cookieParser())

// JSON middleware
app.use(express.json())

// Rate limiting
app.use(limiter)

// Test route
app.get('/', (req, res) => {
  res.send('Welcome to CS ExitPrep API!')
})

// Health check route
// API routes
app.use('/health', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/questions', questionRoutes)
app.use('/api/learning-materials', learningMaterialRoutes)
app.use('/api/ai-tutor', aiTutorRoutes)

// 404 handler
app.use(notFound)

// Central error handler
app.use(errorHandler)

// Start server
const PORT = process.env.PORT || 5000

// Start the server after connecting to MongoDB
const startServer = async () => {
  try {
    await connectDB()

    app.listen(PORT, () => {
      console.log(`CS ExitPrep server running on port ${PORT}`)
    })
  } catch (error) {
    console.error('Server startup failed:', error.message)
    process.exit(1)
  }
}

startServer()

import express from 'express'

const router = express.Router()

// Health check
router.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'CS ExitPrep API is healthy!',
    timestamp: new Date()
  })
})

export default router
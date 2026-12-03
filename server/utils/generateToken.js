import jwt from 'jsonwebtoken'

// Generate authentication token
export const generateToken = (userId) => {

  const secret = process.env.JWT_SECRET

  if (!secret || secret.length < 64) {
    throw new Error('JWT_SECRET is missing or too short.')
  }

  return jwt.sign(
    { id: userId },
    secret,
    { expiresIn: '7d' }
  )
}
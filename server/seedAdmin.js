
import dotenv from 'dotenv'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'

import User from './models/User.js'
import { connectDB } from './config/database.js'

dotenv.config()

const createAdmin = async () => {
  try {
    const { ADMIN_FULL_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env

    // Check required admin information
    if (!ADMIN_FULL_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error('Admin environment variables are missing.')
    }

    if (ADMIN_PASSWORD.length < 12) {
      throw new Error('Admin password must contain at least 12 characters.')
    }

    await connectDB()

    // Check whether admin already exists
    const existingAdmin = await User.findOne({
      email: ADMIN_EMAIL.toLowerCase()
    })

    if (existingAdmin) {
      console.log('An account with this admin email already exists.')
      return
    }

    // Hash admin password
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12)

    // Create admin account
    await User.create({
      fullName: ADMIN_FULL_NAME,
      email: ADMIN_EMAIL,
      passwordHash,
      role: 'admin'
    })

    console.log('Administrator created successfully!')
    console.log('Admin email:', ADMIN_EMAIL)

  } catch (error) {
    console.error('Admin creation failed:', error.message)

  } finally {
    await mongoose.disconnect()
  }
}

createAdmin()

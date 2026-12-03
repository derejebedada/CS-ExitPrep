import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from './config/database.js'
import Theme from './models/Theme.js'

const listThemes = async () => {
  try {
    await connectDB()

    const themes = await Theme.find({})

    console.log('\n===== ALL THEMES =====\n')

    console.log(themes)

  } catch (error) {
    console.error('Error:', error.message)
  } finally {
    await mongoose.disconnect()
  }
}

listThemes()
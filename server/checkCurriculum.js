import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from './config/database.js'

import Theme from './models/Theme.js'
import Subject from './models/Subject.js'
import Topic from './models/Topic.js'
const checkCurriculum = async () => {
  try {
    await connectDB()

    const themes = await Theme.find({}).sort({ order: 1 })

    console.log('\n===== CURRICULUM REPORT =====\n')
    console.log(`Total themes: ${themes.length}`)

    // Theme loop
    for (const theme of themes) {
      console.log(`\n${theme.name}`)

      const subjects = await Subject.find({
        theme: theme._id
      }).sort({ order: 1 })

      console.log(`  Total subjects: ${subjects.length}`)

      // Subject loop
      for (const subject of subjects) {
        const topics = await Topic.find({
          subject: subject._id
        })

        console.log(`  - ${subject.name} (${topics.length} topics)`)

        topics.forEach((topic) => {
          console.log(`      • ${topic.title}`)
        })
      }
    }

  } catch (error) {
    console.error('Curriculum check failed:', error.message)
  } finally {
    await mongoose.disconnect()
  }
}
checkCurriculum()
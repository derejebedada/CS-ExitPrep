
import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from './config/database.js'
import Subject from './models/Subject.js'
import Topic from './models/Topic.js'
import Theme from './models/Theme.js'

const seedTopics = async () => {
  try {
    await connectDB()

    const subjects = await Subject.find({
      isActive: true
    })

    if (subjects.length === 0) {
      throw new Error('No active subjects found.')
    }

    for (const subject of subjects) {
      await Topic.updateOne(
        {
          subject: subject._id,
          slug: 'topics-pending'
        },
        {
          $setOnInsert: {
            subject: subject._id,
            theme: subject.theme,
            title: 'Topics Pending Syllabus',
            slug: 'topics-pending',
            description:
              'TEMPORARY PLACEHOLDER. Replace with verified topics from the official course syllabus.',
            subtopics: [],
            learningOutcomes: [],
            order: 1,
            isActive: true
          }
        },
        { upsert: true }
      )
    }

    console.log('Placeholder topics are ready!')

    const savedTopics = await Topic.find({
      slug: 'topics-pending'
    })
      .populate('subject', 'name')
      .populate('theme', 'name')

    console.log('\n===== PLACEHOLDER TOPICS =====\n')

    savedTopics.forEach((topic) => {
      console.log(
        `${topic.theme?.name} → ${topic.subject?.name} → ${topic.title} | ID: ${topic._id}`
      )
    })

    console.log(`\nTotal placeholder topics: ${savedTopics.length}`)

  } catch (error) {
    console.error('Topic seeding failed:', error.message)
  } finally {
    await mongoose.disconnect()
  }
}

seedTopics()
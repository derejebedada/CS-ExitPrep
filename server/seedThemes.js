
import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from './config/database.js'
import Theme from './models/Theme.js'

const themes = [
  {
    name: 'System Development',
    code: 'SYSTEM_DEV',
    order: 1
  },
  {
    name: 'Programming and Algorithms',
    code: 'PROGRAMMING_ALGORITHMS',
    order: 2
  },
  {
    name: 'Computer Networking and Security',
    code: 'NETWORK_SECURITY',
    order: 3
  },
  {
    name: 'Intelligent Systems',
    code: 'INTELLIGENT_SYSTEMS',
    order: 4
  },
  {
    name: 'Computer Architecture and Operating Systems',
    code: 'COMPUTER_ARCH_OS',
    order: 5
  },
  {
    name: 'Compiler and Complexity',
    code: 'COMPILER_COMPLEXITY',
    order: 6
  }
]

const seedThemes = async () => {
  try {
    await connectDB()

    for (const theme of themes) {
      await Theme.updateOne(
        { code: theme.code },
        {
          $setOnInsert: {
            ...theme,
            weight: 0,
            description: '',
            isActive: true
          }
        },
        { upsert: true }
      )
    }

    console.log('Six curriculum themes are ready!')

    const savedThemes = await Theme.find({})
      .sort({ order: 1 })

    console.log('\n===== SAVED THEMES =====\n')

    savedThemes.forEach((theme) => {
      console.log(`${theme.order}. ${theme.name} | ID: ${theme._id}`)
    })

  } catch (error) {
    console.error('Theme seeding failed:', error.message)
  } finally {
    await mongoose.disconnect()
  }
}

seedThemes()


import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from './config/database.js'
import Theme from './models/Theme.js'
import Subject from './models/Subject.js'

const curriculum = [
  {
    themeCode: 'SYSTEM_DEV',
    subjects: [
      { name: 'Software Engineering', code: 'SOFTWARE_ENGINEERING' },
      { name: 'Web Programming', code: 'WEB_PROGRAMMING' },
      { name: 'Database Systems', code: 'DATABASE_SYSTEMS' }
    ]
  },
  {
    themeCode: 'PROGRAMMING_ALGORITHMS',
    subjects: [
      { name: 'Computer Programming', code: 'COMPUTER_PROGRAMMING' },
      { name: 'Object Oriented Programming', code: 'OOP' },
      { name: 'Design and Analysis of Algorithms', code: 'ALGORITHM_ANALYSIS' },
      { name: 'Data Structures and Algorithms', code: 'DATA_STRUCTURES_ALGORITHMS' }
    ]
  },
  {
    themeCode: 'NETWORK_SECURITY',
    subjects: [
      { name: 'Data Communication and Computer Networking', code: 'DATA_COMM_NETWORKING' },
      { name: 'Computer Security', code: 'COMPUTER_SECURITY' },
      { name: 'Network and System Administration', code: 'NETWORK_SYSTEM_ADMIN' }
    ]
  },
  {
    themeCode: 'INTELLIGENT_SYSTEMS',
    subjects: [
      { name: 'Introduction to Artificial Intelligence', code: 'ARTIFICIAL_INTELLIGENCE' }
    ]
  },
  {
    themeCode: 'COMPUTER_ARCH_OS',
    subjects: [
      { name: 'Operating System', code: 'OPERATING_SYSTEM' },
      { name: 'Computer Organization and Architecture', code: 'COMPUTER_ARCHITECTURE' }
    ]
  },
  {
    themeCode: 'COMPILER_COMPLEXITY',
    subjects: [
      { name: 'Automata and Complexity Theory', code: 'AUTOMATA_COMPLEXITY' },
      { name: 'Compiler Design', code: 'COMPILER_DESIGN' }
    ]
  }
]

const seedSubjects = async () => {
  try {
    await connectDB()

    for (const group of curriculum) {
      const theme = await Theme.findOne({
        code: group.themeCode
      })

      if (!theme) {
        throw new Error(`Theme not found: ${group.themeCode}`)
      }

      for (let index = 0; index < group.subjects.length; index++) {
        const subject = group.subjects[index]

        await Subject.updateOne(
          {
            theme: theme._id,
            name: subject.name
          },
          {
            $setOnInsert: {
              theme: theme._id,
              name: subject.name,
              code: subject.code,
              description: '',
              weight: 0,
              order: index + 1,
              isActive: true
            }
          },
          { upsert: true }
        )
      }
    }

    console.log('Curriculum subjects are ready!')

    const savedSubjects = await Subject.find({})
      .populate('theme', 'name')
      .sort({ theme: 1, order: 1 })

    console.log('\n===== SAVED SUBJECTS =====\n')

    savedSubjects.forEach((subject) => {
      console.log(
        `${subject.theme?.name} → ${subject.name} | ID: ${subject._id}`
      )
    })

    console.log(`\nTotal subjects: ${savedSubjects.length}`)

  } catch (error) {
    console.error('Subject seeding failed:', error.message)
  } finally {
    await mongoose.disconnect()
  }
}

seedSubjects()

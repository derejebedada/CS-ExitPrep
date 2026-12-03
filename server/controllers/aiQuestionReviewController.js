
import mongoose from 'mongoose'
import { GoogleGenAI } from '@google/genai'

import Question from '../models/Question.js'
import Topic from '../models/Topic.js'
import Subject from '../models/Subject.js'
import Theme from '../models/Theme.js'

// ==========================================
// GEMINI CONFIGURATION
// ==========================================

const getGeminiClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured.')
  }

  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
  })
}

// ==========================================
// VALIDATE AND PARSE AI RESPONSE
// ==========================================

const parseAIQuestions = (responseText, requestedCount) => {
  if (!responseText || typeof responseText !== 'string') {
    throw new Error('Gemini returned an empty response.')
  }

  // Remove optional Markdown code fences.
  const cleanedText = responseText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')

  let parsed

  try {
    parsed = JSON.parse(cleanedText)
  } catch {
    throw new Error('Gemini returned invalid JSON. Please try again.')
  }

  const questions = Array.isArray(parsed)
    ? parsed
    : parsed.questions

  if (!Array.isArray(questions)) {
    throw new Error('The AI response does not contain a questions array.')
  }

  if (questions.length !== requestedCount) {
    throw new Error(
      `Expected ${requestedCount} questions, but received ${questions.length}.`
    )
  }

  return questions.map((question, index) => {
    const questionText = String(question.questionText || '').trim()
    const explanation = String(question.explanation || '').trim()

    if (questionText.length < 10 || questionText.length > 2000) {
      throw new Error(`Question ${index + 1} has invalid question text.`)
    }

    if (
      !Array.isArray(question.options) ||
      question.options.length !== 4
    ) {
      throw new Error(
        `Question ${index + 1} must have exactly four options.`
      )
    }

    const options = question.options.map(option =>
      String(option || '').trim()
    )

    if (options.some(option => !option || option.length > 500)) {
      throw new Error(
        `Question ${index + 1} contains an invalid option.`
      )
    }

    if (
      !Number.isInteger(question.correctAnswer) ||
      question.correctAnswer < 0 ||
      question.correctAnswer > 3
    ) {
      throw new Error(
        `Question ${index + 1} has an invalid correct answer.`
      )
    }

    if (explanation.length > 3000) {
      throw new Error(
        `Question ${index + 1} has an explanation that is too long.`
      )
    }

    return {
      questionText,
      options,
      correctAnswer: question.correctAnswer,
      explanation
    }
  })
}

// ==========================================
// GENERATE AI QUESTIONS
// ==========================================

export const generateAIQuestions = async (req, res) => {
  try {
    const {
      topicRef,
      difficulty = 'medium',
      count = 5,
      instructions = ''
    } = req.body

    // Validate topic ID.
    if (!mongoose.isValidObjectId(topicRef)) {
      return res.status(400).json({
        success: false,
        message: 'A valid topic must be selected.'
      })
    }

    // Validate difficulty.
    if (!['easy', 'medium', 'hard'].includes(difficulty)) {
      return res.status(400).json({
        success: false,
        message: 'Difficulty must be easy, medium, or hard.'
      })
    }

    // Validate question count.
    if (!Number.isInteger(count) || count < 1 || count > 10) {
      return res.status(400).json({
        success: false,
        message: 'Question count must be between 1 and 10.'
      })
    }

    if (
      typeof instructions !== 'string' ||
      instructions.length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: 'Additional instructions must be under 1000 characters.'
      })
    }

    // Find the selected topic.
    const topic = await Topic.findById(topicRef)
      .populate('subject')
      .populate('theme')

    if (!topic || !topic.isActive) {
      return res.status(404).json({
        success: false,
        message: 'The selected topic does not exist or is inactive.'
      })
    }

    const subject = topic.subject
    const theme = topic.theme

    if (!subject || !subject.isActive || !theme || !theme.isActive) {
      return res.status(400).json({
        success: false,
        message: 'The topic, subject, or theme is inactive or unavailable.'
      })
    }

    // Verify that the topic and subject belong to the same theme.
    if (
      subject.theme.toString() !== theme._id.toString()
    ) {
      return res.status(400).json({
        success: false,
        message: 'The topic has an inconsistent curriculum relationship.'
      })
    }

    // Build the AI prompt using database curriculum information.
    const prompt = `
You are an expert Ethiopian Computer Science university instructor
and national exit examination question writer.

Generate exactly ${count} original multiple-choice questions.

CURRICULUM:
Theme: ${theme.name}
Subject: ${subject.name}
Topic: ${topic.title}
Topic description: ${topic.description || 'Not provided'}
Subtopics: ${
      topic.subtopics?.map(item => item.title).join(', ') || 'Not provided'
    }
Learning outcomes: ${
      topic.learningOutcomes?.join('; ') || 'Not provided'
    }

DIFFICULTY: ${difficulty}

ADDITIONAL INSTRUCTIONS:
${instructions.trim() || 'Follow the topic and its learning outcomes.'}

REQUIREMENTS:
1. Every question must assess the selected topic.
2. Use clear, academically correct English.
3. Each question must have exactly four distinct answer options.
4. Exactly one option must be correct.
5. correctAnswer must be the zero-based index of the correct option.
6. Include a helpful explanation for the correct answer.
7. Avoid duplicate questions.
8. Do not include question numbers.
9. Do not invent curriculum references.
10. Return valid JSON only, without Markdown or extra commentary.

REQUIRED JSON FORMAT:
{
  "questions": [
    {
      "questionText": "Question text",
      "options": [
        "Option A",
        "Option B",
        "Option C",
        "Option D"
      ],
      "correctAnswer": 0,
      "explanation": "Explanation of the correct answer."
    }
  ]
}
`

    const ai = getGeminiClient()

    const result = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.4,
        maxOutputTokens: 6000
      }
    })

    const generatedQuestions = parseAIQuestions(
      result.text,
      count
    )

    // Save questions only after validating the complete AI response.
    const questionsToSave = generatedQuestions.map(question => ({
      ...question,

      subject: subject.name,
      topic: topic.title,

      themeRef: theme._id,
      subjectRef: subject._id,
      topicRef: topic._id,

      difficulty,

      status: 'pending_review',
      source: 'ai',
      reviewStatus: 'pending',

      createdBy: req.user._id
    }))

    const savedQuestions = await Question.insertMany(
      questionsToSave
    )

    return res.status(201).json({
      success: true,
      message: `${savedQuestions.length} AI questions generated and submitted for review.`,
      count: savedQuestions.length,
      questions: savedQuestions
    })
  } catch (error) {
    console.error('Generate AI questions error:', error)

    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to generate AI questions.'
    })
  }
}

// ==========================================
// GET AI QUESTIONS FOR ADMIN REVIEW
// ==========================================

export const getAIQuestionsForReview = async (req, res) => {
  try {
    const {
      status = 'pending',
      page = 1,
      limit = 10
    } = req.query

    const allowedStatuses = [
      'pending',
      'approved',
      'rejected'
    ]

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid review status.'
      })
    }

    const parsedPage = Number(page)
    const parsedLimit = Number(limit)

    if (
      !Number.isInteger(parsedPage) ||
      parsedPage < 1 ||
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > 50
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination values.'
      })
    }

    const filter = {
      source: 'ai',
      reviewStatus: status
    }

    const [questions, total] = await Promise.all([
      Question.find(filter)
        .populate('themeRef', 'name code')
        .populate('subjectRef', 'name')
        .populate('topicRef', 'title')
        .populate('createdBy', 'fullName email')
        .populate('reviewedBy', 'fullName email')
        .sort({ createdAt: -1 })
        .skip((parsedPage - 1) * parsedLimit)
        .limit(parsedLimit),

      Question.countDocuments(filter)
    ])

    return res.status(200).json({
      success: true,
      questions,
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages: Math.ceil(total / parsedLimit)
      }
    })
  } catch (error) {
    console.error('Get AI review questions error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve AI questions.'
    })
  }
}

// ==========================================
// APPROVE AI QUESTION
// ==========================================

export const approveAIQuestion = async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid question ID.'
      })
    }

    const question = await Question.findOne({
      _id: id,
      source: 'ai',
      reviewStatus: 'pending'
    })

    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Pending AI question not found.'
      })
    }

    question.reviewStatus = 'approved'
    question.reviewedBy = req.user._id
    question.reviewedAt = new Date()
    question.reviewFeedback = ''
    question.status = 'published'

    await question.save()

    return res.status(200).json({
      success: true,
      message: 'AI question approved and published successfully.',
      question
    })
  } catch (error) {
    console.error('Approve AI question error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to approve AI question.'
    })
  }
}

// ==========================================
// REJECT AI QUESTION
// ==========================================

export const rejectAIQuestion = async (req, res) => {
  try {
    const { id } = req.params
    const { feedback = '' } = req.body

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid question ID.'
      })
    }

    if (
      typeof feedback !== 'string' ||
      feedback.length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: 'Feedback must be under 1000 characters.'
      })
    }

    const question = await Question.findOne({
      _id: id,
      source: 'ai',
      reviewStatus: 'pending'
    })

    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Pending AI question not found.'
      })
    }

    question.reviewStatus = 'rejected'
    question.reviewedBy = req.user._id
    question.reviewedAt = new Date()
    question.reviewFeedback = feedback.trim()
    question.status = 'draft'

    await question.save()

    return res.status(200).json({
      success: true,
      message: 'AI question rejected and saved as a draft.',
      question
    })
  } catch (error) {
    console.error('Reject AI question error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to reject AI question.'
    })
  }
}

import { z } from 'zod'

// Reusable MongoDB ObjectId validation
const objectIdSchema = z.string().regex(
  /^[0-9a-fA-F]{24}$/,
  'Invalid MongoDB ID.'
)

// Student registration validation
export const registerSchema = z.object({
  fullName: z.string()
    .trim()
    .min(2, 'Name must contain at least 2 characters.')
    .max(80, 'Name cannot exceed 80 characters.'),

    email: z.string()
    .trim()
    .email('Please enter a valid email address.')
    .toLowerCase()
    .refine(
      (email) => /^[a-z0-9._%+-]+@gmail\.com$/.test(email),
      'Only Gmail addresses ending in @gmail.com are allowed.'
    ),

  password: z.string()
    .min(8, 'Password must contain at least 8 characters.')
    .max(72, 'Password is too long.')
})

// Student login validation
export const loginSchema = z.object({
  email: z.string()
    .trim()
    .email('Please enter a valid email address.')
    .toLowerCase(),

  password: z.string()
    .min(1, 'Password is required.')
    .max(72, 'Password is too long.')
})

// Admin question creation validation
export const createQuestionSchema = z.object({
  questionText: z.string()
    .trim()
    .min(10, 'Question must contain at least 10 characters.')
    .max(2000, 'Question is too long.'),

  options: z.array(
    z.string()
      .trim()
      .min(1, 'Option cannot be empty.')
      .max(500, 'Option is too long.')
  ).length(4, 'A question must have exactly four options.'),

  correctAnswer: z.number()
    .int('Correct answer must be a whole number.')
    .min(0)
    .max(3),

  explanation: z.string()
    .trim()
    .max(2000, 'Explanation is too long.')
    .default(''),

  // Legacy fields: optional when topicRef is provided
  subject: z.string()
    .trim()
    .min(2, 'Subject must contain at least 2 characters.')
    .max(100)
    .optional(),

  topic: z.string()
    .trim()
    .min(2, 'Topic must contain at least 2 characters.')
    .max(100)
    .optional(),

  // New curriculum reference
  topicRef: objectIdSchema.optional(),

  difficulty: z.enum(['easy', 'medium', 'hard'])
    .default('medium')

}).refine(
  (data) =>
    Boolean(data.topicRef) ||
    (Boolean(data.subject) && Boolean(data.topic)),
  {
    message: 'Provide topicRef or both subject and topic.',
    path: ['topicRef']
  }
)

// Update question validation
export const updateQuestionSchema = z.object({
  questionText: z.string()
    .trim()
    .min(10)
    .max(2000)
    .optional(),

  options: z.array(
    z.string().trim().min(1).max(500)
  ).length(4).optional(),

  correctAnswer: z.number()
    .int()
    .min(0)
    .max(3)
    .optional(),

  explanation: z.string()
    .trim()
    .max(2000)
    .optional(),

  subject: z.string()
    .trim()
    .min(2)
    .max(100)
    .optional(),

  topic: z.string()
    .trim()
    .min(2)
    .max(100)
    .optional(),

  // New curriculum reference
  topicRef: objectIdSchema.optional(),

  difficulty: z.enum(['easy', 'medium', 'hard'])
    .optional()

}).refine(
  (data) => Object.keys(data).length > 0,
  'At least one field must be provided.'
)

// Student answer validation
export const submitAnswerSchema = z.object({
  answer: z.number()
    .int('Answer must be a whole number.')
    .min(0, 'Answer cannot be less than 0.')
    .max(3, 'Answer cannot be greater than 3.')
})

// Validate bulk question actions
export const bulkQuestionSchema = z.object({
  questionIds: z.array(
    z.string().regex(
      /^[0-9a-fA-F]{24}$/,
      'Invalid question ID.'
    )
  )
    .min(1, 'Select at least one question.')
    .max(100, 'You can select up to 100 questions.')
})
// Admin curriculum topic creation validation
export const createTopicSchema = z.object({
  subjectId: objectIdSchema,

  title: z.string()
    .trim()
    .min(2, 'Topic title must contain at least 2 characters.')
    .max(200, 'Topic title cannot exceed 200 characters.'),

  description: z.string()
    .trim()
    .max(1000, 'Description cannot exceed 1000 characters.')
    .default(''),

  order: z.number()
    .int('Topic order must be a whole number.')
    .min(0, 'Topic order cannot be negative.')
    .default(1)
})

// Validate updating an existing topic
export const updateTopicSchema = z.object({
  title: z.string()
    .trim()
    .min(2, 'Topic title must contain at least 2 characters.')
    .max(200, 'Topic title cannot exceed 200 characters.'),

  description: z.string()
    .trim()
    .max(1000, 'Description cannot exceed 1000 characters.')
    .optional(),

  order: z.number()
    .int('Topic order must be a whole number.')
    .min(0, 'Topic order cannot be negative.')
    .optional()
})
// Add learning outcome validation
export const addLearningOutcomeSchema = z.object({
  outcome: z.string()
    .trim()
    .min(5, 'Learning outcome must contain at least 5 characters.')
    .max(300, 'Learning outcome cannot exceed 300 characters.')
})
// Update learning outcome validation
export const updateLearningOutcomeSchema = z.object({
  outcome: z.string()
    .trim()
    .min(5, 'Learning outcome must contain at least 5 characters.')
    .max(300, 'Learning outcome cannot exceed 300 characters.')
})

// Learning outcome URL parameters validation
export const learningOutcomeParamsSchema = z.object({
  id: objectIdSchema,

  index: z.string()
    .regex(/^(0|[1-9]\d*)$/, 'Index must be a non-negative whole number.')
})

// Topic URL parameter validation
export const topicParamsSchema = z.object({
  id: objectIdSchema
})
// Validate adding or updating a subtopic
export const subtopicSchema = z.object({
  title: z.string()
    .trim()
    .min(3, 'Subtopic title must contain at least 3 characters.')
    .max(200, 'Subtopic title cannot exceed 200 characters.'),

  order: z.number()
    .int('Subtopic order must be a whole number.')
    .min(0, 'Subtopic order cannot be negative.')
    .optional()
    .default(0)
})

// ========================================
// MOCK EXAM SUBMISSION VALIDATION
// ========================================

export const submitMockExamSchema = z.object({
  sessionId: objectIdSchema,

  answers: z.array(
    z.object({
      questionId: objectIdSchema,

      selectedAnswer: z.number()
        .int('Selected answer must be a whole number.')
        .min(0, 'Selected answer cannot be less than 0.')
        .max(3, 'Selected answer cannot be greater than 3.')
        .nullable()
    })
  )
    .min(1, 'At least one answer entry is required.')
    .max(100, 'An exam cannot contain more than 100 answers.')
});

// ========================================
// MODULE MANAGEMENT VALIDATION
// ========================================

// Create a module inside a subject
export const createModuleSchema = z.object({
  subjectId: objectIdSchema,

  title: z.string()
    .trim()
    .min(2, 'Module title must contain at least 2 characters.')
    .max(200, 'Module title cannot exceed 200 characters.'),

  description: z.string()
    .trim()
    .max(2000, 'Description cannot exceed 2000 characters.')
    .default(''),

  order: z.number()
    .int('Module order must be a whole number.')
    .min(0, 'Module order cannot be negative.')
    .default(0)
})

// Update an existing module
export const updateModuleSchema = z.object({
  title: z.string()
    .trim()
    .min(2)
    .max(200)
    .optional(),

  description: z.string()
    .trim()
    .max(2000)
    .optional(),

  order: z.number()
    .int()
    .min(0)
    .optional()
}).refine(
  (data) => Object.keys(data).length > 0,
  'At least one field must be provided.'
)

// Module URL parameter validation
export const moduleParamsSchema = z.object({
  id: objectIdSchema
})

// Assign an existing topic to a module.
// Use null to remove the topic from its module.
export const assignTopicModuleSchema = z.object({
  moduleId: objectIdSchema.nullable()
})

// ========================================
// LEARNING MATERIAL VALIDATION
// ========================================

// Create learning material for a topic
export const createLearningMaterialSchema = z.object({
  topicId: objectIdSchema,

  title: z.string()
    .trim()
    .min(2, 'Material title must contain at least 2 characters.')
    .max(200, 'Material title cannot exceed 200 characters.'),

  summary: z.string()
    .trim()
    .max(1000, 'Summary cannot exceed 1000 characters.')
    .default(''),

  content: z.string()
    .trim()
    .min(1, 'Material content is required.')
    .max(1000000, 'Material content is too long.'),

  order: z.number()
    .int('Material order must be a whole number.')
    .min(0, 'Material order cannot be negative.')
    .default(0)
});

// Update existing learning material
export const updateLearningMaterialSchema = z.object({
  title: z.string()
    .trim()
    .min(2)
    .max(200)
    .optional(),

  summary: z.string()
    .trim()
    .max(1000)
    .optional(),

  content: z.string()
    .trim()
    .min(1)
    .max(1000000)
    .optional(),

  order: z.number()
    .int()
    .min(0)
    .optional()
}).refine(
  (data) => Object.keys(data).length > 0,
  'At least one field must be provided.'
);

// Learning material URL parameter validation
export const learningMaterialParamsSchema = z.object({
  id: objectIdSchema
});

// Subject URL parameter validation
export const subjectParamsSchema = z.object({
  subjectId: objectIdSchema
});

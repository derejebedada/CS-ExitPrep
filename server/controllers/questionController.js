import mongoose from "mongoose";
import Question from "../models/Question.js";
import Topic from "../models/Topic.js";
import Attempt from "../models/Attempt.js";
import ExamSession from "../models/ExamSession.js";
import Exam from "../models/Exam.js";

// Check whether a MongoDB ID is valid
const isValidId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};
// Get curriculum information from a selected topic
const getTopicDetails = async (topicRef) => {
  const topic = await Topic.findById(topicRef)
    .populate("subject")
    .populate("theme");

  if (
    !topic ||
    !topic.isActive ||
    !topic.subject ||
    !topic.subject.isActive ||
    !topic.theme ||
    !topic.theme.isActive
  ) {
    return null;
  }

  // Make sure the topic and subject belong to the same theme.
  if (String(topic.subject.theme) !== String(topic.theme._id)) {
    return null;
  }

  return {
    themeRef: topic.theme._id,
    subjectRef: topic.subject._id,
    topicRef: topic._id,

    // Keep old text fields for existing features.
    subject: topic.subject.name,
    topic: topic.title,
  };
};

// ========================================
// CREATE A NEW QUESTION
// ========================================

export const createQuestion = async (req, res, next) => {
  try {
    const {
      questionText,
      options,
      correctAnswer,
      explanation,
      subject,
      topic,
      topicRef,
      difficulty,
    } = req.body;

    let curriculum = {
      subject,
      topic,
      themeRef: null,
      subjectRef: null,
      topicRef: null,
    };

    // If a topic ID is provided, get its real curriculum data.
    if (topicRef) {
      const details = await getTopicDetails(topicRef);

      if (!details) {
        return res.status(400).json({
          success: false,
          message: "Selected topic is invalid or inactive.",
        });
      }

      curriculum = details;
    }

    const question = await Question.create({
      questionText,
      options,
      correctAnswer,
      explanation,

      subject: curriculum.subject,
      topic: curriculum.topic,

      themeRef: curriculum.themeRef,
      subjectRef: curriculum.subjectRef,
      topicRef: curriculum.topicRef,

      difficulty,
      createdBy: req.user._id,
      status: "draft",
    });

    res.status(201).json({
      success: true,
      message: "Question created successfully.",
      question,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// GET ALL QUESTIONS FOR ADMIN
// ========================================

export const getAllQuestions = async (req, res, next) => {
  try {
    const questions = await Question.find()
      .sort({ createdAt: -1 })
      .populate("createdBy", "fullName email");

    res.status(200).json({
      success: true,
      count: questions.length,
      questions,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// UPDATE AN EXISTING QUESTION
// ========================================

export const updateQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ID
    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID.",
      });
    }

    // Find the existing question
    const existingQuestion = await Question.findById(id);

    if (!existingQuestion) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    // Allowed fields
    const allowedFields = [
      "questionText",
      "options",
      "correctAnswer",
      "explanation",
      "subject",
      "topic",
      "topicRef",
      "difficulty",
    ];

    const updateData = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    // Prevent empty updates
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one question field to update.",
      });
    }

    // Handle new curriculum reference
    if (updateData.topicRef) {
      const details = await getTopicDetails(updateData.topicRef);

      if (!details) {
        return res.status(400).json({
          success: false,
          message: "Selected topic is invalid or inactive.",
        });
      }

      updateData.subject = details.subject;
      updateData.topic = details.topic;
      updateData.themeRef = details.themeRef;
      updateData.subjectRef = details.subjectRef;
      updateData.topicRef = details.topicRef;
    }

    // If old text fields are changed without topicRef,
    // clear the new curriculum references.
    else if (
      updateData.subject !== undefined ||
      updateData.topic !== undefined
    ) {
      updateData.themeRef = null;
      updateData.subjectRef = null;
      updateData.topicRef = null;
    }

    const question = await Question.findByIdAndUpdate(
      id,
      { $set: updateData },
      {
        returnDocument: "after",
        runValidators: true,
      },
    );

    res.status(200).json({
      success: true,
      message: "Question updated successfully.",
      question,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// ARCHIVE A QUESTION
// ========================================

export const deleteQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID.",
      });
    }

    const question = await Question.findByIdAndUpdate(
      id,
      { $set: { status: "archived" } },
      {
        returnDocument: "after",
        runValidators: true,
      },
    );

    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Question archived successfully.",
      questionId: question._id,
      status: question.status,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// PUBLISH A QUESTION
// ========================================

export const publishQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID.",
      });
    }

    // Find the question first
    const existingQuestion = await Question.findById(id);

    if (!existingQuestion) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    // Archived questions cannot be published
    if (existingQuestion.status === "archived") {
      return res.status(400).json({
        success: false,
        message:
          "Archived questions cannot be published. Restore the question first.",
      });
    }

    // Avoid unnecessary updates
    if (existingQuestion.status === "published") {
      return res.status(200).json({
        success: true,
        message: "This question is already published.",
        questionId: existingQuestion._id,
        status: existingQuestion.status,
      });
    }

    // Publish draft or reviewed questions
    const question = await Question.findByIdAndUpdate(
      id,
      { $set: { status: "published" } },
      {
        returnDocument: "after",
        runValidators: true,
      },
    );

    res.status(200).json({
      success: true,
      message: "Question published successfully.",
      questionId: question._id,
      status: question.status,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// GET PUBLISHED QUESTIONS FOR STUDENTS
// ========================================

export const getPublishedQuestions = async (req, res, next) => {
  try {
    const questions = await Question.find({
      status: "published",
    })
      // Never send answers before student submission
      .select("-correctAnswer -explanation -createdBy")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: questions.length,
      questions,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// SUBMIT AN ANSWER
// ========================================

export const submitAnswer = async (req, res, next) => {
  try {
    const { answer } = req.body;
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID.",
      });
    }

    const question = await Question.findOne({
      _id: id,
      status: "published",
    });

    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    if (!Number.isInteger(answer) || answer < 0 || answer > 3) {
      return res.status(400).json({
        success: false,
        message: "Answer must be between 0 and 3.",
      });
    }

    const isCorrect = answer === question.correctAnswer;

    // Save the student's attempt
    const attempt = await Attempt.create({
      student: req.user._id,
      question: question._id,
      selectedAnswer: answer,
      isCorrect,
    });

    res.status(200).json({
      success: true,
      attemptId: attempt._id,
      isCorrect,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation,
      message: isCorrect
        ? "Correct answer! Well done."
        : "Not quite. Review the explanation and try again.",
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// GET STUDENT ATTEMPT HISTORY
// ========================================

export const getMyAttempts = async (req, res, next) => {
  try {
    const attempts = await Attempt.find({
      student: req.user._id,
    })
      .populate("question", "questionText subject topic difficulty")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: attempts.length,
      attempts,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// GET STUDENT STATISTICS
// ========================================

export const getMyStatistics = async (req, res, next) => {
  try {
    const attempts = await Attempt.find({
      student: req.user._id,
    });

    const totalAttempts = attempts.length;

    const correctAnswers = attempts.filter(
      (attempt) => attempt.isCorrect,
    ).length;

    const incorrectAnswers = totalAttempts - correctAnswers;

    const accuracy =
      totalAttempts > 0
        ? Math.round((correctAnswers / totalAttempts) * 100)
        : 0;

    res.status(200).json({
      success: true,
      statistics: {
        totalAttempts,
        correctAnswers,
        incorrectAnswers,
        accuracy,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// ANALYZE PERFORMANCE BY TOPIC
// ========================================

export const getTopicPerformance = async (req, res, next) => {
  try {
    const performance = await Attempt.aggregate([
      {
        $match: {
          student: req.user._id,
        },
      },
      {
        $lookup: {
          from: "questions",
          localField: "question",
          foreignField: "_id",
          as: "questionDetails",
        },
      },
      {
        $unwind: "$questionDetails",
      },
      {
        $group: {
          _id: "$questionDetails.topic",
          totalAttempts: { $sum: 1 },
          correctAnswers: {
            $sum: {
              $cond: ["$isCorrect", 1, 0],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          topic: "$_id",
          totalAttempts: 1,
          correctAnswers: 1,
          accuracy: {
            $round: [
              {
                $multiply: [
                  {
                    $divide: ["$correctAnswers", "$totalAttempts"],
                  },
                  100,
                ],
              },
              2,
            ],
          },
        },
      },
      {
        $sort: {
          accuracy: 1,
        },
      },
    ]);

    res.status(200).json({
      success: true,
      topicPerformance: performance,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// GENERATE STUDY RECOMMENDATIONS
// ========================================

export const getStudyRecommendations = async (req, res, next) => {
  try {
    const performance = await Attempt.aggregate([
      {
        $match: {
          student: req.user._id,
        },
      },
      {
        $lookup: {
          from: "questions",
          localField: "question",
          foreignField: "_id",
          as: "questionDetails",
        },
      },
      {
        $unwind: "$questionDetails",
      },
      {
        $group: {
          _id: "$questionDetails.topic",
          totalAttempts: { $sum: 1 },
          correctAnswers: {
            $sum: {
              $cond: ["$isCorrect", 1, 0],
            },
          },
        },
      },
    ]);

    const recommendations = performance.map((topic) => {
      const accuracy = Math.round(
        (topic.correctAnswers / topic.totalAttempts) * 100,
      );

      let priority;
      let recommendation;

      if (accuracy < 50) {
        priority = "high";
        recommendation = "Focus on this topic and practice more questions.";
      } else if (accuracy < 75) {
        priority = "medium";
        recommendation = "Review this topic and strengthen your understanding.";
      } else {
        priority = "low";
        recommendation =
          "Good progress! Continue practicing to maintain your performance.";
      }

      return {
        topic: topic._id,
        accuracy,
        priority,
        recommendation,
      };
    });

    res.status(200).json({
      success: true,
      recommendations,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// GET STUDENT DASHBOARD OVERVIEW
// ========================================

export const getStudentDashboard = async (req, res, next) => {
  try {
    // 1. Get all attempts made by this student
    const attempts = await Attempt.find({
      student: req.user._id,
    });

    const totalAttempts = attempts.length;

    const correctAnswers = attempts.filter(
      (attempt) => attempt.isCorrect,
    ).length;

    const accuracy =
      totalAttempts > 0
        ? Math.round((correctAnswers / totalAttempts) * 100)
        : 0;

    // 2. Get the five weakest topics
    const weakTopics = await Attempt.aggregate([
      {
        $match: {
          student: req.user._id,
        },
      },
      {
        $lookup: {
          from: "questions",
          localField: "question",
          foreignField: "_id",
          as: "questionDetails",
        },
      },
      {
        $unwind: "$questionDetails",
      },
      {
        $group: {
          _id: "$questionDetails.topic",
          totalAttempts: { $sum: 1 },
          correctAnswers: {
            $sum: {
              $cond: ["$isCorrect", 1, 0],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          topic: "$_id",
          totalAttempts: 1,
          accuracy: {
            $round: [
              {
                $multiply: [
                  {
                    $divide: ["$correctAnswers", "$totalAttempts"],
                  },
                  100,
                ],
              },
              2,
            ],
          },
        },
      },
      {
        $sort: {
          accuracy: 1,
        },
      },
      {
        $limit: 5,
      },
    ]);

    // 3. Calculate performance for each theme
    const themePerformance = await Attempt.aggregate([
      {
        $match: {
          student: req.user._id,
        },
      },
      {
        $lookup: {
          from: "questions",
          localField: "question",
          foreignField: "_id",
          as: "questionDetails",
        },
      },
      {
        $unwind: "$questionDetails",
      },
      {
        $match: {
          "questionDetails.themeRef": { $ne: null },
        },
      },
      {
        $group: {
          _id: "$questionDetails.themeRef",
          totalAttempts: { $sum: 1 },
          correctAnswers: {
            $sum: {
              $cond: ["$isCorrect", 1, 0],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          themeId: "$_id",
          totalAttempts: 1,
          correctAnswers: 1,
          incorrectAnswers: {
            $subtract: ["$totalAttempts", "$correctAnswers"],
          },
          accuracy: {
            $round: [
              {
                $multiply: [
                  {
                    $divide: ["$correctAnswers", "$totalAttempts"],
                  },
                  100,
                ],
              },
              2,
            ],
          },
        },
      },
    ]);

    // 4. Calculate performance for each subject
    const subjectPerformance = await Attempt.aggregate([
      {
        $match: {
          student: req.user._id,
        },
      },
      {
        $lookup: {
          from: "questions",
          localField: "question",
          foreignField: "_id",
          as: "questionDetails",
        },
      },
      {
        $unwind: "$questionDetails",
      },
      {
        $match: {
          "questionDetails.subjectRef": { $ne: null },
        },
      },
      {
        $group: {
          _id: "$questionDetails.subjectRef",
          totalAttempts: { $sum: 1 },
          correctAnswers: {
            $sum: {
              $cond: ["$isCorrect", 1, 0],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          subjectId: "$_id",
          totalAttempts: 1,
          correctAnswers: 1,
          incorrectAnswers: {
            $subtract: ["$totalAttempts", "$correctAnswers"],
          },
          accuracy: {
            $round: [
              {
                $multiply: [
                  {
                    $divide: ["$correctAnswers", "$totalAttempts"],
                  },
                  100,
                ],
              },
              2,
            ],
          },
        },
      },
    ]);

    // 5. Return all dashboard information
    res.status(200).json({
      success: true,
      dashboard: {
        totalAttempts,
        correctAnswers,
        incorrectAnswers: totalAttempts - correctAnswers,
        accuracy,
        weakTopics,
        themePerformance,
        subjectPerformance,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// GET STUDENT PROFILE
// ========================================

export const getStudentProfile = async (req, res, next) => {
  try {
    const user = req.user;

    res.status(200).json({
      success: true,
      profile: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        university: user.university,
        studentId: user.studentId,
        graduationYear: user.graduationYear,
        targetExamDate: user.targetExamDate,
        dailyStudyMinutes: user.dailyStudyMinutes,
        diagnosticCompleted: user.diagnosticCompleted,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};
// Restore an archived question
export const restoreQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID.",
      });
    }

    // Find the question
    const question = await Question.findById(id);

    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    // Only archived questions can be restored
    if (question.status !== "archived") {
      return res.status(400).json({
        success: false,
        message: "Only archived questions can be restored.",
      });
    }

    // Restore as draft
    question.status = "draft";

    await question.save();

    res.status(200).json({
      success: true,
      message: "Question restored successfully.",
      question,
    });
  } catch (error) {
    next(error);
  }
};
// Bulk restore selected archived questions
export const bulkRestoreQuestions = async (req, res, next) => {
  try {
    const { questionIds } = req.body;

    // Validate input
    if (!Array.isArray(questionIds) || questionIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one question ID.",
      });
    }

    // Validate all MongoDB IDs
    const invalidIds = questionIds.some(
      (id) => !mongoose.Types.ObjectId.isValid(id),
    );

    if (invalidIds) {
      return res.status(400).json({
        success: false,
        message: "One or more question IDs are invalid.",
      });
    }

    // Restore only archived questions as drafts
    const result = await Question.updateMany(
      {
        _id: { $in: questionIds },
        status: "archived",
      },
      {
        $set: { status: "draft" },
      },
      {
        runValidators: true,
      },
    );

    res.status(200).json({
      success: true,
      message: "Archived questions restored successfully.",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
};
// Bulk publish selected questions
export const bulkPublishQuestions = async (req, res, next) => {
  try {
    const { questionIds } = req.body;

    const result = await Question.updateMany(
      {
        _id: { $in: questionIds },
        status: { $in: ["draft", "pending_review"] },
      },
      {
        $set: { status: "published" },
      },
    );

    res.status(200).json({
      success: true,
      message: "Selected questions published successfully.",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
};

// Bulk archive selected questions
export const bulkArchiveQuestions = async (req, res, next) => {
  try {
    const { questionIds } = req.body;

    const result = await Question.updateMany(
      {
        _id: { $in: questionIds },
        status: { $ne: "archived" },
      },
      {
        $set: { status: "archived" },
      },
    );

    res.status(200).json({
      success: true,
      message: "Selected questions archived successfully.",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
};
// Permanently delete an archived question
export const permanentlyDeleteQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID.",
      });
    }

    // Find the question
    const question = await Question.findById(id);

    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    // Only archived questions can be permanently deleted
    if (question.status !== "archived") {
      return res.status(400).json({
        success: false,
        message: "Only archived questions can be permanently deleted.",
      });
    }

    // Check whether student attempts exist
    const existingAttempts = await Attempt.exists({
      question: question._id,
    });

    if (existingAttempts) {
      return res.status(409).json({
        success: false,
        message:
          "Cannot permanently delete this question because student attempts exist.",
      });
    }

    // Permanently delete the question
    await Question.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Question permanently deleted successfully.",
      questionId: id,
    });
  } catch (error) {
    next(error);
  }
};

// Permanently delete multiple archived questions
export const bulkPermanentlyDeleteQuestions = async (req, res, next) => {
  try {
    const { questionIds } = req.body;

    // Validate the question IDs array
    if (
      !Array.isArray(questionIds) ||
      questionIds.length === 0 ||
      questionIds.length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide between 1 and 100 question IDs.",
      });
    }

    // Check that every ID is valid
    const invalidIds = questionIds.some((id) => !isValidId(id));

    if (invalidIds) {
      return res.status(400).json({
        success: false,
        message: "One or more question IDs are invalid.",
      });
    }

    // Remove duplicate IDs
    const uniqueIds = [...new Set(questionIds.map(String))];

    // Find only archived questions
    const archivedQuestions = await Question.find({
      _id: { $in: uniqueIds },
      status: "archived",
    }).select("_id");

    const archivedIds = archivedQuestions.map((question) =>
      question._id.toString(),
    );

    // Find archived questions that have student attempts
    const questionsWithAttempts = await Attempt.distinct("question", {
      question: { $in: archivedIds },
    });

    const protectedIds = questionsWithAttempts.map((id) => id.toString());

    // Keep only archived questions without student attempts
    const deletableIds = archivedIds.filter((id) => !protectedIds.includes(id));

    // Permanently delete eligible questions
    let deletedCount = 0;

    if (deletableIds.length > 0) {
      const result = await Question.deleteMany({
        _id: { $in: deletableIds },
        status: "archived",
      });

      deletedCount = result.deletedCount;
    }

    const skippedCount = uniqueIds.length - deletedCount;

    return res.status(200).json({
      success: true,
      message: `${deletedCount} question(s) permanently deleted. ${skippedCount} question(s) skipped.`,
      deletedCount,
      skippedCount,
      protectedQuestionIds: protectedIds,
    });
  } catch (error) {
    next(error);
  }
};

export const startMockExam = async (req, res, next) => {
  try {
    const { examType, subject, examId } = req.body;

    let numberOfQuestions;
    let durationMinutes;
    let sessionExamType;
    let selectedExam = null;
    let questions = [];

    // ==========================================
    // 1. ADMIN-CREATED EXAM
    // ==========================================

    if (examId) {
      if (!mongoose.Types.ObjectId.isValid(examId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid exam ID.",
        });
      }

      selectedExam = await Exam.findOne({
        _id: examId,
        status: "published",
        isActive: true,
      });

      if (!selectedExam) {
        return res.status(404).json({
          success: false,
          message: "This examination is unavailable.",
        });
      }

      numberOfQuestions = selectedExam.totalQuestions;
      durationMinutes = selectedExam.durationMinutes;
      sessionExamType = selectedExam.type;

      if (!selectedExam.blueprint.length) {
        return res.status(400).json({
          success: false,
          message: "This examination has no curriculum blueprint.",
        });
      }

      // Calculate question quotas for each theme/difficulty combination.
      const combinations = [];

      selectedExam.blueprint.forEach((item) => {
        ["easy", "medium", "hard"].forEach((difficulty) => {
          const percentage =
            (item.percent * selectedExam.difficultyMix[difficulty]) / 100;

          const exactCount = (numberOfQuestions * percentage) / 100;

          combinations.push({
            theme: item.theme,
            difficulty,
            exactCount,
            count: Math.floor(exactCount),
            remainder: exactCount - Math.floor(exactCount),
          });
        });
      });

      // Distribute remaining questions using largest remainders.
      let remaining =
        numberOfQuestions -
        combinations.reduce((sum, item) => sum + item.count, 0);

      combinations.sort((a, b) => b.remainder - a.remainder);

      for (let i = 0; i < remaining; i++) {
        combinations[i].count++;
      }

      // Select questions for each combination.
      for (const combination of combinations) {
        if (combination.count === 0) continue;

        const filter = {
          status: "published",
          themeRef: combination.theme,
          difficulty: combination.difficulty,
        };

        const available = await Question.countDocuments(filter);

        if (available < combination.count) {
          return res.status(400).json({
            success: false,
            message:
              `Not enough ${combination.difficulty} questions ` +
              `in one of the selected themes. Required: ` +
              `${combination.count}, available: ${available}.`,
          });
        }

        const selectedQuestions = await Question.aggregate([
          { $match: filter },
          { $sample: { size: combination.count } },
          {
            $project: {
              questionText: 1,
              options: 1,
              subject: 1,
              topic: 1,
              difficulty: 1,
              themeRef: 1,
            },
          },
        ]);

        questions.push(...selectedQuestions);
      }

      // Shuffle the complete question list when configured.
      if (selectedExam.shuffleQuestions) {
        questions.sort(() => Math.random() - 0.5);
      }
      // Shuffle answer options while preserving their original indexes.
      questions = questions.map((question) => {
        const originalOptions = question.options.map(
          (option, originalIndex) => ({
            text: option,
            originalIndex,
          }),
        );

        const displayedOptions = selectedExam.shuffleOptions
          ? [...originalOptions].sort(() => Math.random() - 0.5)
          : originalOptions;

        return {
          ...question,

          // Options displayed to the student
          options: displayedOptions.map((option) => option.text),

          // Maps displayed option indexes to original indexes
          optionOrder: displayedOptions.map((option) => option.originalIndex),
        };
      });
    }
    // ==========================================
    // 2. EXISTING EXAM MODES
    // ==========================================
    else {
      const examConfigurations = {
        full: 100,
        quick: 20,
        subject: 30,
      };

      const examDurations = {
        full: 120,
        quick: 30,
        subject: 45,
      };

      if (!examConfigurations[examType]) {
        return res.status(400).json({
          success: false,
          message: "Invalid exam type.",
        });
      }

      if (examType === "subject" && !subject) {
        return res.status(400).json({
          success: false,
          message: "Please select a subject.",
        });
      }

      const requestedCount = Number(req.body.questionCount);

      const isDevelopmentTest =
        process.env.NODE_ENV !== "production" &&
        Number.isInteger(requestedCount) &&
        requestedCount >= 1 &&
        requestedCount <= examConfigurations[examType];

      numberOfQuestions = isDevelopmentTest
        ? requestedCount
        : examConfigurations[examType];

      durationMinutes = examDurations[examType];
      sessionExamType = examType;

      const filter = {
        status: "published",
      };

      if (examType === "subject") {
        filter.subject = subject;
      }

      const availableQuestions = await Question.countDocuments(filter);

      if (availableQuestions < numberOfQuestions) {
        return res.status(400).json({
          success: false,
          message:
            `Not enough published questions. Required: ` +
            `${numberOfQuestions}, available: ${availableQuestions}.`,
        });
      }

      questions = await Question.aggregate([
        { $match: filter },
        { $sample: { size: numberOfQuestions } },
        {
          $project: {
            questionText: 1,
            options: 1,
            subject: 1,
            topic: 1,
            difficulty: 1,
          },
        },
      ]);
    }

    // ==========================================
    // 3. CREATE STUDENT EXAM SESSION
    // ==========================================

    const startedAt = new Date();

    const expiresAt = new Date(
      startedAt.getTime() + durationMinutes * 60 * 1000,
    );

    const examSession = await ExamSession.create({
      student: req.user._id,
      exam: selectedExam ? selectedExam._id : null,
      examType: sessionExamType,
      subject: examType === "subject" ? subject : null,
      questions: questions.map((question) => question._id),
      startedAt,
      expiresAt,
    });

    res.status(200).json({
      success: true,
      sessionId: examSession._id,
      examId: selectedExam ? selectedExam._id : null,
      examTitle: selectedExam ? selectedExam.title : null,
      examType: sessionExamType,
      totalQuestions: questions.length,
      durationMinutes,
      startedAt,
      expiresAt,
      questions,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET PUBLISHED EXAMS FOR STUDENTS
// ==========================================

export const getPublishedExams = async (req, res, next) => {
  try {
    const exams = await Exam.find({
      status: "published",
      isActive: true,
    })
      .populate("blueprint.theme", "name code")
      .select(
        "title description type totalQuestions durationMinutes passMarkPercent blueprint difficultyMix shuffleQuestions shuffleOptions",
      )
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: exams.length,
      exams,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// SUBMIT AND GRADE MOCK EXAM
// ========================================

export const submitMockExam = async (req, res, next) => {
  try {
    const { sessionId, answers } = req.body;

    // Validate submitted answers
    if (!Array.isArray(answers)) {
      return res.status(400).json({
        success: false,
        message: "Submitted answers must be an array.",
      });
    }

    if (answers.length !== examSession.questions.length) {
      return res.status(400).json({
        success: false,
        message: "You must submit an answer record for every exam question.",
      });
    }

    // Validate each submitted answer
    const hasInvalidAnswer = answers.some((item) => {
      return (
        !item ||
        typeof item.questionId !== "string" ||
        !mongoose.Types.ObjectId.isValid(item.questionId) ||
        !(
          item.selectedAnswer === null ||
          (Number.isInteger(item.selectedAnswer) &&
            item.selectedAnswer >= 0 &&
            item.selectedAnswer <= 3)
        )
      );
    });

    if (hasInvalidAnswer) {
      return res.status(400).json({
        success: false,
        message: "One or more submitted answers are invalid.",
      });
    }

    // Find the student's exam session
    const examSession = await ExamSession.findOne({
      _id: sessionId,
      student: req.user._id,
    });

    if (!examSession) {
      return res.status(404).json({
        success: false,
        message: "Exam session not found.",
      });
    }

    // Prevent submitting an exam more than once
    if (examSession.status !== "in_progress") {
      return res.status(400).json({
        success: false,
        message: "This exam has already been submitted or expired.",
      });
    }

    // Check whether the exam has expired
    const isExpired = new Date() >= examSession.expiresAt;

    // Allow submission after expiration.
    // Unanswered questions will automatically count as incorrect.
    if (isExpired) {
      console.log("Exam submitted after expiration.");
    }

    // Prevent duplicate question submissions
    const questionIds = answers.map((item) => item.questionId);
    const uniqueIds = [...new Set(questionIds)];

    if (uniqueIds.length !== questionIds.length) {
      return res.status(400).json({
        success: false,
        message: "Duplicate questions are not allowed.",
      });
    }

    // Confirm every submitted question belongs to this exam
    const sessionQuestionIds = examSession.questions.map((id) => id.toString());

    const submittedIds = uniqueIds.map((id) => id.toString());

    if (
      sessionQuestionIds.length !== submittedIds.length ||
      !sessionQuestionIds.every((id) => submittedIds.includes(id))
    ) {
      return res.status(400).json({
        success: false,
        message: "Submitted questions do not match this exam.",
      });
    }

    // Load the exam questions
    const questions = await Question.find({
      _id: { $in: uniqueIds },
      status: "published",
    });

    if (questions.length !== sessionQuestionIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more exam questions are unavailable.",
      });
    }

    // Prepare question lookup
    const questionMap = new Map(
      questions.map((question) => [question._id.toString(), question]),
    );

    let correctAnswers = 0;

    // Grade and prepare student attempts
    const attempts = answers.map((item) => {
      const question = questionMap.get(item.questionId);

      // Unanswered questions are automatically incorrect.
      const isCorrect =
        item.selectedAnswer !== null &&
        item.selectedAnswer === question.correctAnswer;

      if (isCorrect) {
        correctAnswers++;
      }

      return {
        student: req.user._id,
        question: question._id,
        selectedAnswer: item.selectedAnswer,
        isCorrect,
      };
    });

    // Save exam attempts
    await Attempt.insertMany(attempts);

    // Calculate exam results
    const totalQuestions = answers.length;
    const incorrectAnswers = totalQuestions - correctAnswers;

    const accuracy = Math.round((correctAnswers / totalQuestions) * 100);

    const result = {
      totalQuestions,
      correctAnswers,
      incorrectAnswers,
      accuracy,
    };

    // Update exam session
    examSession.status = "submitted";
    examSession.submittedAt = new Date();
    examSession.result = result;

    await examSession.save();

    res.status(200).json({
      success: true,
      message: "Mock exam submitted successfully.",
      result: {
        examType: examSession.examType,
        ...result,
      },
    });
  } catch (error) {
    next(error);
  }
};

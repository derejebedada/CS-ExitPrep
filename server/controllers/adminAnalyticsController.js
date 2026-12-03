
import User from "../models/User.js";
import Question from "../models/Question.js";
import Attempt from "../models/Attempt.js";
import ExamSession from "../models/ExamSession.js";

// Get platform analytics for the admin dashboard
export const getAdminAnalytics = async (req, res, next) => {
  try {
    // Analytics period: last 30 days
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 29);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const [
      totalStudents,
      activeStudents,
      inactiveStudents,
      totalQuestions,
      publishedQuestions,
      pendingQuestions,
      totalAttempts,
      correctAttempts,
      incorrectAttempts,
      completedExams,
      inProgressExams,
      averageExamAccuracy,
      registrationTrend,
      practiceTrend,
      difficultyDistribution,
      subjectDistribution,
      topicPerformance,
      examTypeDistribution,
      aiQuestionStatistics,
    ] = await Promise.all([
      // Student statistics
      User.countDocuments({ role: "student" }),

      User.countDocuments({
        role: "student",
        isActive: true,
      }),

      User.countDocuments({
        role: "student",
        isActive: false,
      }),

      // Question statistics
      Question.countDocuments({
        status: { $ne: "archived" },
      }),

      Question.countDocuments({
        status: "published",
      }),

      Question.countDocuments({
        status: "pending_review",
      }),

      // Practice statistics
      Attempt.countDocuments(),

      Attempt.countDocuments({
        isCorrect: true,
      }),

      Attempt.countDocuments({
        isCorrect: false,
      }),

      // Exam statistics
      ExamSession.countDocuments({
        status: "submitted",
      }),

      ExamSession.countDocuments({
        status: "in_progress",
      }),

      ExamSession.aggregate([
        {
          $match: {
            status: "submitted",
            "result.accuracy": { $exists: true },
          },
        },
        {
          $group: {
            _id: null,
            averageAccuracy: {
              $avg: "$result.accuracy",
            },
          },
        },
      ]),

      // Student registration trend
      User.aggregate([
        {
          $match: {
            role: "student",
            createdAt: { $gte: thirtyDaysAgo },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "UTC",
              },
            },
            registrations: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Daily practice activity
      Attempt.aggregate([
        {
          $match: {
            createdAt: { $gte: thirtyDaysAgo },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "UTC",
              },
            },
            attempts: { $sum: 1 },
            correct: {
              $sum: {
                $cond: ["$isCorrect", 1, 0],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Questions by difficulty
      Question.aggregate([
        {
          $match: {
            status: { $ne: "archived" },
          },
        },
        {
          $group: {
            _id: "$difficulty",
            count: { $sum: 1 },
          },
        },
      ]),

      // Questions by subject
      Question.aggregate([
        {
          $match: {
            status: { $ne: "archived" },
          },
        },
        {
          $group: {
            _id: "$subject",
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ]),

      // Student performance by topic
      Attempt.aggregate([
        {
          $lookup: {
            from: "questions",
            localField: "question",
            foreignField: "_id",
            as: "questionData",
          },
        },
        { $unwind: "$questionData" },
        {
          $group: {
            _id: "$questionData.topic",
            totalAttempts: { $sum: 1 },
            correctAttempts: {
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
            correctAttempts: 1,
            accuracy: {
              $round: [
                {
                  $multiply: [
                    {
                      $divide: [
                        "$correctAttempts",
                        "$totalAttempts",
                      ],
                    },
                    100,
                  ],
                },
                1,
              ],
            },
          },
        },
        { $sort: { accuracy: 1 } },
        { $limit: 10 },
      ]),

      // Exam participation by type
      ExamSession.aggregate([
        {
          $match: {
            status: "submitted",
          },
        },
        {
          $group: {
            _id: "$examType",
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ]),

      // AI-generated question statistics
      Question.aggregate([
        {
          $match: {
            source: "ai",
          },
        },
        {
          $group: {
            _id: "$reviewStatus",
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    // Fill missing dates with zero values
    const formatDailyTrend = (data, valueFields) => {
      const dataMap = new Map(
        data.map((item) => [item._id, item])
      );

      const result = [];

      for (let i = 0; i < 30; i++) {
        const date = new Date(thirtyDaysAgo);
        date.setUTCDate(date.getUTCDate() + i);

        const dateKey = date.toISOString().slice(0, 10);
        const existing = dataMap.get(dateKey);

        const entry = {
          date: dateKey,
        };

        valueFields.forEach((field) => {
          entry[field] = existing?.[field] || 0;
        });

        result.push(entry);
      }

      return result;
    };

    const studentRegistrationTrend = formatDailyTrend(
      registrationTrend,
      ["registrations"]
    );

    const practiceActivityTrend = formatDailyTrend(
      practiceTrend,
      ["attempts", "correct"]
    );

    // Practice accuracy
    const practiceAccuracy =
      totalAttempts > 0
        ? Number(
            ((correctAttempts / totalAttempts) * 100).toFixed(1)
          )
        : 0;

    // Average exam accuracy
    const examAccuracy =
      averageExamAccuracy.length > 0
        ? Number(
            averageExamAccuracy[0].averageAccuracy.toFixed(1)
          )
        : 0;

    // Format AI question statistics
    const aiStats = {
      total: 0,
      pending: 0,
      approved: 0,
      rejected: 0,
      notRequired: 0,
    };

    aiQuestionStatistics.forEach((item) => {
      aiStats.total += item.count;

      if (item._id === "pending") {
        aiStats.pending = item.count;
      } else if (item._id === "approved") {
        aiStats.approved = item.count;
      } else if (item._id === "rejected") {
        aiStats.rejected = item.count;
      } else if (item._id === "not_required") {
        aiStats.notRequired = item.count;
      }
    });

    // Return analytics
    res.status(200).json({
      success: true,
      analytics: {
        period: {
          startDate: thirtyDaysAgo,
          endDate: now,
          days: 30,
        },

        students: {
          total: totalStudents,
          active: activeStudents,
          inactive: inactiveStudents,
        },

        questions: {
          total: totalQuestions,
          published: publishedQuestions,
          pending: pendingQuestions,
          byDifficulty: difficultyDistribution.map((item) => ({
            difficulty: item._id,
            count: item.count,
          })),
          bySubject: subjectDistribution.map((item) => ({
            subject: item._id || "Unassigned",
            count: item.count,
          })),
        },

        practice: {
          totalAttempts,
          correctAttempts,
          incorrectAttempts,
          accuracy: practiceAccuracy,
          dailyActivity: practiceActivityTrend,
        },

        exams: {
          completed: completedExams,
          inProgress: inProgressExams,
          averageAccuracy: examAccuracy,
          byType: examTypeDistribution.map((item) => ({
            examType: item._id,
            count: item.count,
          })),
        },

        registrationTrend: studentRegistrationTrend,

        challengingTopics: topicPerformance,

        aiQuestions: aiStats,
      },
    });
  } catch (error) {
    next(error);
  }
};

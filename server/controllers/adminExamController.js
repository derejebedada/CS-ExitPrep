import mongoose from "mongoose";
import Exam from "../models/Exam.js";
import Theme from "../models/Theme.js";
import ExamSession from "../models/ExamSession.js";

// ==========================================
// CREATE A NEW EXAM
// ==========================================

export const createExam = async (req, res, next) => {
  try {
    const {
      title,
      description,
      type,
      totalQuestions,
      durationMinutes,
      passMarkPercent,
      blueprint,
      difficultyMix,
      shuffleQuestions,
      shuffleOptions,
    } = req.body;

    // Validate exam title
    if (!title || title.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: "Exam title must contain at least 3 characters.",
      });
    }

    // Validate exam type
    if (!["diagnostic", "mock"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Exam type must be diagnostic or mock.",
      });
    }

    // Validate question count
    if (
      !Number.isInteger(totalQuestions) ||
      totalQuestions < 5 ||
      totalQuestions > 200
    ) {
      return res.status(400).json({
        success: false,
        message: "Total questions must be between 5 and 200.",
      });
    }

    // Validate duration
    if (
      !Number.isInteger(durationMinutes) ||
      durationMinutes < 5 ||
      durationMinutes > 360
    ) {
      return res.status(400).json({
        success: false,
        message: "Duration must be between 5 and 360 minutes.",
      });
    }

    // Validate blueprint
    if (!Array.isArray(blueprint) || blueprint.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one theme must be included in the blueprint.",
      });
    }

    // Blueprint percentages must total 100
    const totalBlueprintPercent = blueprint.reduce(
      (total, item) => total + Number(item.percent),
      0,
    );

    if (totalBlueprintPercent !== 100) {
      return res.status(400).json({
        success: false,
        message: "Blueprint percentages must total exactly 100%.",
      });
    }

    // Validate theme IDs
    const themeIds = blueprint.map((item) => item.theme);
    if (totalBlueprintPercent !== 100) {
      return res.status(400).json({
        success: false,
        message: "Blueprint percentages must total exactly 100%.",
      });
    }

    const uniqueThemeIds = new Set(themeIds.map(String));

    if (uniqueThemeIds.size !== themeIds.length) {
      return res.status(400).json({
        success: false,
        message: "A theme cannot appear more than once in the blueprint.",
      });
    }
    if (themeIds.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
      return res.status(400).json({
        success: false,
        message: "One or more theme IDs are invalid.",
      });
    }

    // Confirm all themes exist and are active
    const activeThemes = await Theme.find({
      _id: { $in: themeIds },
      isActive: true,
    });

    if (activeThemes.length !== new Set(themeIds.map(String)).size) {
      return res.status(400).json({
        success: false,
        message: "One or more selected themes are missing or inactive.",
      });
    }

    // Validate difficulty distribution
    const difficulty = difficultyMix || {
      easy: 30,
      medium: 50,
      hard: 20,
    };

    const difficultyTotal =
      Number(difficulty.easy) +
      Number(difficulty.medium) +
      Number(difficulty.hard);

    if (
      difficultyTotal !== 100 ||
      ["easy", "medium", "hard"].some(
        (level) =>
          !Number.isFinite(Number(difficulty[level])) ||
          Number(difficulty[level]) < 0 ||
          Number(difficulty[level]) > 100,
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Difficulty percentages must total exactly 100%.",
      });
    }

    // Create the exam
    const exam = await Exam.create({
      title: title.trim(),
      description,
      type,
      totalQuestions,
      durationMinutes,
      passMarkPercent,
      blueprint,
      difficultyMix: difficulty,
      shuffleQuestions,
      shuffleOptions,
      createdBy: req.user._id,
      status: "draft",
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: "Exam created successfully.",
      exam,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET ALL EXAMS FOR ADMIN
// ==========================================

export const getAllExams = async (req, res, next) => {
  try {
    const exams = await Exam.find()
      .populate("createdBy", "fullName email")
      .populate("blueprint.theme", "name code")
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

// ==========================================
// UPDATE AN EXISTING EXAM
// ==========================================

export const updateExam = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam ID.",
      });
    }

    // Find existing exam
    const exam = await Exam.findById(id);

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: "Exam not found.",
      });
    }

    // Archived exams cannot be edited
    if (exam.status === "archived") {
      return res.status(400).json({
        success: false,
        message: "Restore the exam before editing it.",
      });
    }

    // Allowed fields
    const allowedFields = [
      "title",
      "description",
      "type",
      "totalQuestions",
      "durationMinutes",
      "passMarkPercent",
      "blueprint",
      "difficultyMix",
      "shuffleQuestions",
      "shuffleOptions",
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
        message: "Please provide at least one field to update.",
      });
    }

    // Validate title
    if (
      updateData.title !== undefined &&
      (typeof updateData.title !== "string" ||
        updateData.title.trim().length < 3)
    ) {
      return res.status(400).json({
        success: false,
        message: "Exam title must contain at least 3 characters.",
      });
    }

    // Validate exam type
    if (
      updateData.type !== undefined &&
      !["diagnostic", "mock"].includes(updateData.type)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam type.",
      });
    }

    // Validate question count
    if (
      updateData.totalQuestions !== undefined &&
      (!Number.isInteger(updateData.totalQuestions) ||
        updateData.totalQuestions < 5 ||
        updateData.totalQuestions > 200)
    ) {
      return res.status(400).json({
        success: false,
        message: "Total questions must be between 5 and 200.",
      });
    }

    // Validate duration
    if (
      updateData.durationMinutes !== undefined &&
      (!Number.isInteger(updateData.durationMinutes) ||
        updateData.durationMinutes < 5 ||
        updateData.durationMinutes > 360)
    ) {
      return res.status(400).json({
        success: false,
        message: "Duration must be between 5 and 360 minutes.",
      });
    }

    // Validate pass mark
    if (
      updateData.passMarkPercent !== undefined &&
      updateData.passMarkPercent !== null &&
      (!Number.isFinite(updateData.passMarkPercent) ||
        updateData.passMarkPercent < 0 ||
        updateData.passMarkPercent > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Pass mark must be between 0 and 100.",
      });
    }

    // Validate blueprint if provided
    if (updateData.blueprint !== undefined) {
      if (
        !Array.isArray(updateData.blueprint) ||
        updateData.blueprint.length === 0
      ) {
        return res.status(400).json({
          success: false,
          message: "At least one theme is required.",
        });
      }

      const totalPercent = updateData.blueprint.reduce(
        (total, item) => total + Number(item.percent),
        0,
      );

      if (totalPercent !== 100) {
        return res.status(400).json({
          success: false,
          message: "Blueprint percentages must total exactly 100%.",
        });
      }

      const themeIds = updateData.blueprint.map((item) => item.theme);

      if (
        themeIds.some((themeId) => !mongoose.Types.ObjectId.isValid(themeId))
      ) {
        return res.status(400).json({
          success: false,
          message: "One or more theme IDs are invalid.",
        });
      }

      const activeThemes = await Theme.find({
        _id: { $in: themeIds },
        isActive: true,
      });

      if (activeThemes.length !== new Set(themeIds.map(String)).size) {
        return res.status(400).json({
          success: false,
          message: "One or more selected themes are missing or inactive.",
        });
      }
    }

    // Validate difficulty mix if provided
    if (updateData.difficultyMix !== undefined) {
      const difficulty = updateData.difficultyMix;

      const levels = ["easy", "medium", "hard"];

      if (
        !difficulty ||
        levels.some(
          (level) =>
            !Number.isFinite(difficulty[level]) ||
            difficulty[level] < 0 ||
            difficulty[level] > 100,
        ) ||
        levels.reduce((total, level) => total + difficulty[level], 0) !== 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Difficulty percentages must total exactly 100%.",
        });
      }
    }

    // Update the exam
    Object.assign(exam, updateData);

    if (updateData.title !== undefined) {
      exam.title = updateData.title.trim();
    }

    await exam.save();

    res.status(200).json({
      success: true,
      message: "Exam updated successfully.",
      exam,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// PUBLISH AN EXAM
// ==========================================

export const publishExam = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam ID.",
      });
    }

    // Find the exam
    const exam = await Exam.findById(id);

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: "Exam not found.",
      });
    }

    // Archived exams must be restored first
    if (exam.status === "archived") {
      return res.status(400).json({
        success: false,
        message: "Restore this exam before publishing it.",
      });
    }

    // Prevent publishing an inactive exam
    if (!exam.isActive) {
      return res.status(400).json({
        success: false,
        message: "Activate this exam before publishing it.",
      });
    }

    // Validate blueprint
    const totalBlueprintPercent = exam.blueprint.reduce(
      (total, item) => total + item.percent,
      0,
    );

    if (exam.blueprint.length === 0 || totalBlueprintPercent !== 100) {
      return res.status(400).json({
        success: false,
        message: "Exam blueprint must contain themes totaling 100%.",
      });
    }

    // Publish exam
    exam.status = "published";

    await exam.save();

    res.status(200).json({
      success: true,
      message: "Exam published successfully.",
      exam,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// ARCHIVE AN EXAM
// ==========================================

export const archiveExam = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam ID.",
      });
    }

    // Find the exam
    const exam = await Exam.findById(id);

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: "Exam not found.",
      });
    }

    // Prevent archiving an already archived exam
    if (exam.status === "archived") {
      return res.status(400).json({
        success: false,
        message: "This exam is already archived.",
      });
    }

    // Archive the exam
    exam.status = "archived";
    exam.isActive = false;

    await exam.save();

    res.status(200).json({
      success: true,
      message: "Exam archived successfully.",
      exam,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// RESTORE AN ARCHIVED EXAM
// ==========================================

export const restoreExam = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam ID.",
      });
    }

    // Find the exam
    const exam = await Exam.findById(id);

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: "Exam not found.",
      });
    }

    // Only archived exams can be restored
    if (exam.status !== "archived") {
      return res.status(400).json({
        success: false,
        message: "Only archived exams can be restored.",
      });
    }

    // Restore as a draft
    exam.status = "draft";
    exam.isActive = true;

    await exam.save();

    res.status(200).json({
      success: true,
      message: "Exam restored successfully as a draft.",
      exam,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// ACTIVATE OR DEACTIVATE AN EXAM
// ==========================================

export const toggleExamStatus = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam ID.",
      });
    }

    const exam = await Exam.findById(id);

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: "Exam not found.",
      });
    }

    if (exam.status === "archived") {
      return res.status(400).json({
        success: false,
        message: "Restore the exam before changing its availability.",
      });
    }

    exam.isActive = !exam.isActive;

    await exam.save();

    res.status(200).json({
      success: true,
      message: exam.isActive
        ? "Exam activated successfully."
        : "Exam deactivated successfully.",
      exam,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET EXAM MANAGEMENT STATISTICS
// ==========================================

export const getExamStatistics = async (req, res, next) => {
  try {
    const [
      totalExams,
      publishedExams,
      draftExams,
      archivedExams,
      activeExams,
      inactiveExams,
      diagnosticExams,
      mockExams,
    ] = await Promise.all([
      Exam.countDocuments(),
      Exam.countDocuments({ status: "published" }),
      Exam.countDocuments({ status: "draft" }),
      Exam.countDocuments({ status: "archived" }),
      Exam.countDocuments({ isActive: true }),
      Exam.countDocuments({ isActive: false }),
      Exam.countDocuments({ type: "diagnostic" }),
      Exam.countDocuments({ type: "mock" }),
    ]);

    res.status(200).json({
      success: true,
      statistics: {
        totalExams,
        publishedExams,
        draftExams,
        archivedExams,
        activeExams,
        inactiveExams,
        diagnosticExams,
        mockExams,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET ALL STUDENT EXAM ATTEMPTS
// ==========================================

export const getAllExamAttempts = async (req, res, next) => {
  try {
    const attempts = await ExamSession.find()
      .populate("student", "fullName email")
      .populate("questions", "questionText subject topic difficulty")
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

// ==========================================
// GET ONE STUDENT EXAM ATTEMPT
// ==========================================

export const getExamAttemptDetails = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam attempt ID.",
      });
    }

    const attempt = await ExamSession.findById(id)
      .populate("student", "fullName email")
      .populate(
        "questions",
        "questionText options correctAnswer explanation subject topic difficulty",
      );

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Exam attempt not found.",
      });
    }

    res.status(200).json({
      success: true,
      attempt,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// PERMANENTLY DELETE AN EXAM
// ==========================================

export const permanentlyDeleteExam = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam ID.",
      });
    }

    const exam = await Exam.findById(id);

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: "Exam not found.",
      });
    }

    if (exam.status === "published") {
      return res.status(400).json({
        success: false,
        message: "Archive the exam before permanently deleting it.",
      });
    }

    await Exam.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: "Exam permanently deleted.",
    });
  } catch (error) {
    next(error);
  }
};

import User from "../models/User.js";

// Get all registered students
export const getAllStudents = async (req, res, next) => {
  try {
    const students = await User.find({
      role: "student",
    })
      .select(
        "fullName email university studentId graduationYear readinessScore diagnosticCompleted isActive lastActiveAt createdAt",
      )
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      totalStudents: students.length,
      students,
    });
  } catch (error) {
    next(error);
  }
};
// Update student account status
export const updateStudentStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;

    // Validate account status
    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false.",
      });
    }

    // Find student account
    const student = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: "student",
      },
      {
        isActive,
      },
      {
        returnDocument: "after",
        runValidators: true,
      },
    ).select("fullName email isActive");

    // Check whether student exists
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: isActive
        ? "Student account activated successfully."
        : "Student account deactivated successfully.",
      student,
    });
  } catch (error) {
    next(error);
  }
};

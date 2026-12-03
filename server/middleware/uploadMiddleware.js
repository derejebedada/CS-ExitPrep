
import multer from "multer";
import path from "node:path";

// ========================================
// ALLOWED DOCUMENT TYPES
// ========================================

const allowedMimeTypes = {
  ".pdf": ["application/pdf"],

  ".doc": ["application/msword"],

  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
};

// ========================================
// MULTER CONFIGURATION
// ========================================

// Store uploaded files temporarily in memory.
// They will be sent to Cloudinary by the controller.
const storage = multer.memoryStorage();

// Validate uploaded documents.
const fileFilter = (req, file, callback) => {
  const extension = path.extname(file.originalname).toLowerCase();

  const allowedTypes = allowedMimeTypes[extension];

  if (!allowedTypes || !allowedTypes.includes(file.mimetype)) {
    const error = new Error(
      "Invalid document type. Only PDF, DOC, and DOCX files are allowed."
    );

    error.code = "INVALID_DOCUMENT_TYPE";

    return callback(error);
  }

  callback(null, true);
};

// Configure Multer.
const upload = multer({
  storage,
  fileFilter,

  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
    files: 1,
  },
});

// ========================================
// DOCUMENT UPLOAD MIDDLEWARE
// ========================================

export const uploadDocument = (req, res, next) => {
  upload.single("document")(req, res, (error) => {
    if (error) {
      if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
          return res.status(413).json({
            success: false,
            message: "Document is too large. Maximum allowed size is 10 MB.",
          });
        }

        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }

      return res.status(400).json({
        success: false,
        message: error.message || "Document upload failed.",
      });
    }

    next();
  });
};

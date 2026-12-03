import cloudinary from "../config/cloudinary.js";
import LearningMaterial from "../models/LearningMaterial.js";
import Topic from "../models/Topic.js";
import Subject from "../models/Subject.js";
import Theme from "../models/Theme.js";
import Module from "../models/Module.js";
import path from "node:path";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

// =====================================
// UPLOAD LEARNING MATERIAL DOCUMENT
// =====================================

const hasValidFileSignature = (file) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const buffer = file.buffer;

  if (extension === ".pdf") {
    return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }

  if (extension === ".doc") {
    return buffer.subarray(0, 8).equals(Buffer.from("D0CF11E0A1B11AE1", "hex"));
  }

  if (extension === ".docx") {
    return buffer.subarray(0, 4).equals(Buffer.from("504B0304", "hex"));
  }

  return false;
};

const uploadToCloudinary = (file) => {
  return new Promise((resolve, reject) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const publicId = `${Date.now()}-${randomUUID()}${extension}`;

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: "raw",
        upload_preset: "ml_default",
        folder: "cs-exitprep/learning-materials",
        public_id: publicId,
      },
      (error, result) => {
        if (error) {
          console.error("Cloudinary upload error:", error);
          return reject(error);
        }

        resolve(result);
      },
    );

    uploadStream.end(file.buffer);
  });
};

export const uploadLearningMaterialDocument = async (req, res) => {
  let cloudinaryResult = null;

  try {
    const file = req.file;

    if (!file) {
      return res.status(400).json({
        success: false,
        message: "Please select a document to upload.",
      });
    }

    if (!hasValidFileSignature(file)) {
      return res.status(400).json({
        success: false,
        message: "The document content does not match its file type.",
      });
    }

    const { topicId, title, summary, order } = req.body;

    if (!topicId || !mongoose.isValidObjectId(topicId)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid curriculum topic.",
      });
    }

    if (!title || title.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Title must contain at least 2 characters.",
      });
    }

    if (
      order !== undefined &&
      order !== "" &&
      (!Number.isInteger(Number(order)) || Number(order) < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Order must be a non-negative whole number.",
      });
    }

    const topic = await Topic.findOne({
      _id: topicId,
      isActive: true,
    });

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Active topic not found.",
      });
    }

    const subject = await Subject.findOne({
      _id: topic.subject,
      isActive: true,
    });

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Active subject not found.",
      });
    }

    const theme = await Theme.findOne({
      _id: subject.theme,
      isActive: true,
    });

    if (!theme) {
      return res.status(404).json({
        success: false,
        message: "Active theme not found.",
      });
    }

    let moduleId = null;

    if (topic.module) {
      const activeModule = await Module.findOne({
        _id: topic.module,
        isActive: true,
      });

      if (!activeModule) {
        return res.status(400).json({
          success: false,
          message: "The topic's module is not active.",
        });
      }

      moduleId = activeModule._id;
    }

    const existingMaterial = await LearningMaterial.findOne({
      topic: topic._id,
      title: title.trim(),
    });

    if (existingMaterial) {
      return res.status(409).json({
        success: false,
        message:
          "A learning material with this title already exists in this topic.",
      });
    }

    // Upload the actual document to Cloudinary.
    cloudinaryResult = await uploadToCloudinary(file);

    const extension = path
      .extname(file.originalname)
      .toLowerCase()
      .replace(".", "");

    // Save only document metadata and its Cloudinary URL in MongoDB.
    const material = await LearningMaterial.create({
      theme: theme._id,
      subject: subject._id,
      module: moduleId,
      topic: topic._id,
      title: title.trim(),
      summary: summary ? summary.trim() : "",
      content: "",
      file: {
        url: cloudinaryResult.secure_url,
        publicId: cloudinaryResult.public_id,
        originalName: file.originalname,
        format: extension,
        mimeType: file.mimetype,
        size: file.size,
        storageProvider: "cloudinary",
      },
      status: "draft",
      order: order === undefined || order === "" ? 0 : Number(order),
    });

    await material.populate([
      { path: "theme", select: "name code" },
      { path: "subject", select: "name code" },
      { path: "module", select: "name code" },
      { path: "topic", select: "name code" },
    ]);

    return res.status(201).json({
      success: true,
      message: "Document uploaded successfully. It is saved as a draft.",
      material,
    });
  } catch (error) {
    // Remove the Cloudinary file if saving the MongoDB record failed.
    if (cloudinaryResult?.public_id) {
      try {
        await cloudinary.uploader.destroy(cloudinaryResult.public_id, {
          resource_type: "raw",
        });
      } catch (cleanupError) {
        console.error("Cloudinary cleanup failed:", cleanupError.message);
      }
    }

    console.error("Upload learning material error:", error);

    return res.status(500).json({
      success: false,
      message: "Document upload failed.",
    });
  }
};

// ========================================
// CREATE LEARNING MATERIAL
// ========================================

export const createLearningMaterial = async (req, res) => {
  try {
    const { topicId, title, summary, content, order } = req.body;

    // 1. Find the active topic
    const topic = await Topic.findOne({
      _id: topicId,
      isActive: true,
    });

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Active topic not found.",
      });
    }

    // 2. Find the active subject
    const subject = await Subject.findOne({
      _id: topic.subject,
      isActive: true,
    });

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Active subject not found.",
      });
    }

    // 3. Find the active theme
    const theme = await Theme.findOne({
      _id: topic.theme,
      isActive: true,
    });

    if (!theme) {
      return res.status(404).json({
        success: false,
        message: "Active theme not found.",
      });
    }

    // 4. Find the topic's active module, if assigned
    let moduleId = null;

    if (topic.module) {
      const module = await Module.findOne({
        _id: topic.module,
        isActive: true,
      });

      if (!module) {
        return res.status(400).json({
          success: false,
          message: "The topic's assigned module is not active.",
        });
      }

      // Verify curriculum relationships
      if (
        module.subject.toString() !== subject._id.toString() ||
        module.theme.toString() !== theme._id.toString()
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid topic and module relationship.",
        });
      }

      moduleId = module._id;
    }

    // 5. Check for duplicate material title within this topic
    const existingMaterial = await LearningMaterial.findOne({
      topic: topic._id,
      title: title.trim(),
      status: { $ne: "archived" },
    });

    if (existingMaterial) {
      return res.status(409).json({
        success: false,
        message: "A material with this title already exists in this topic.",
      });
    }

    // 6. Create the material as a draft
    const material = await LearningMaterial.create({
      theme: theme._id,
      subject: subject._id,
      module: moduleId,
      topic: topic._id,
      title,
      summary: summary || "",
      content,
      status: "draft",
      order: order ?? 0,
    });

    return res.status(201).json({
      success: true,
      message: "Learning material created successfully.",
      material,
    });
  } catch (error) {
    console.error("Create learning material error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create learning material.",
    });
  }
};

// ========================================
// GET ALL LEARNING MATERIALS (ADMIN)
// ========================================

export const getAllLearningMaterials = async (req, res) => {
  try {
    const { status, topicId, subjectId, moduleId, search } = req.query;

    // Build database filters
    const filters = {};

    // Filter by material status
    if (status && ["draft", "published", "archived"].includes(status)) {
      filters.status = status;
    }

    // Filter by topic
    if (topicId) {
      filters.topic = topicId;
    }

    // Filter by subject
    if (subjectId) {
      filters.subject = subjectId;
    }

    // Filter by module
    if (moduleId) {
      filters.module = moduleId;
    }

    // Search material titles and summaries
    if (search && search.trim()) {
      const searchRegex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i",
      );

      filters.$or = [{ title: searchRegex }, { summary: searchRegex }];
    }

    // Retrieve materials and populate curriculum information
    const materials = await LearningMaterial.find(filters)
      .populate("theme", "name")
      .populate("subject", "name")
      .populate("module", "title")
      .populate("topic", "title")
      .sort({ createdAt: -1, order: 1 });

    return res.status(200).json({
      success: true,
      totalMaterials: materials.length,
      materials,
    });
  } catch (error) {
    console.error("Get all learning materials error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve learning materials.",
    });
  }
};

// ========================================
// UPDATE LEARNING MATERIAL
// ========================================

export const updateLearningMaterial = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, summary, content, order } = req.body;

    // 1. Find the material
    const material = await LearningMaterial.findById(id);

    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Learning material not found.",
      });
    }

    // 2. Prevent editing archived materials
    if (material.status === "archived") {
      return res.status(400).json({
        success: false,
        message: "Cannot update an archived learning material.",
      });
    }

    // 3. Check for duplicate titles within the same topic
    if (title !== undefined) {
      const existingMaterial = await LearningMaterial.findOne({
        topic: material.topic,
        title: title.trim(),
        _id: { $ne: material._id },
        status: { $ne: "archived" },
      });

      if (existingMaterial) {
        return res.status(409).json({
          success: false,
          message: "A material with this title already exists in this topic.",
        });
      }

      material.title = title;
    }

    // 4. Update the summary
    if (summary !== undefined) {
      material.summary = summary;
    }

    // 5. Update the Markdown content
    if (content !== undefined) {
      material.content = content;
    }

    // 6. Update display order
    if (order !== undefined) {
      material.order = order;
    }

    // 7. Save changes
    await material.save();

    return res.status(200).json({
      success: true,
      message: "Learning material updated successfully.",
      material,
    });
  } catch (error) {
    console.error("Update learning material error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update learning material.",
    });
  }
};

// ========================================
// PUBLISH LEARNING MATERIAL
// ========================================

export const publishLearningMaterial = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Find the material
    const material = await LearningMaterial.findById(id);

    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Learning material not found.",
      });
    }

    // 2. Prevent publishing archived materials
    if (material.status === "archived") {
      return res.status(400).json({
        success: false,
        message: "Restore this material before publishing it.",
      });
    }

    // 3. Verify its topic is still active
    const topic = await Topic.findOne({
      _id: material.topic,
      isActive: true,
    });

    if (!topic) {
      return res.status(400).json({
        success: false,
        message: "Cannot publish material because its topic is archived.",
      });
    }

    // 4. Verify its subject is still active
    const subject = await Subject.findOne({
      _id: material.subject,
      isActive: true,
    });

    if (!subject) {
      return res.status(400).json({
        success: false,
        message: "Cannot publish material because its subject is archived.",
      });
    }

    // 5. Verify its theme is still active
    const theme = await Theme.findOne({
      _id: material.theme,
      isActive: true,
    });

    if (!theme) {
      return res.status(400).json({
        success: false,
        message: "Cannot publish material because its theme is archived.",
      });
    }

    // 6. Verify the assigned module, if one exists
    if (material.module) {
      const module = await Module.findOne({
        _id: material.module,
        isActive: true,
      });

      if (!module) {
        return res.status(400).json({
          success: false,
          message: "Cannot publish material because its module is archived.",
        });
      }
    }

    // 7. Publish the material
    material.status = "published";

    await material.save();

    return res.status(200).json({
      success: true,
      message: "Learning material published successfully.",
      material,
    });
  } catch (error) {
    console.error("Publish learning material error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to publish learning material.",
    });
  }
};

// ========================================
// ARCHIVE LEARNING MATERIAL
// ========================================

export const archiveLearningMaterial = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Find the material
    const material = await LearningMaterial.findById(id);

    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Learning material not found.",
      });
    }

    // 2. Check whether it is already archived
    if (material.status === "archived") {
      return res.status(400).json({
        success: false,
        message: "Learning material is already archived.",
      });
    }

    // 3. Archive the material
    material.status = "archived";

    await material.save();

    return res.status(200).json({
      success: true,
      message: "Learning material archived successfully.",
      material,
    });
  } catch (error) {
    console.error("Archive learning material error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to archive learning material.",
    });
  }
};

// ========================================
// RESTORE LEARNING MATERIAL
// ========================================

export const restoreLearningMaterial = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Find the material
    const material = await LearningMaterial.findById(id);

    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Learning material not found.",
      });
    }

    // 2. Check whether it is archived
    if (material.status !== "archived") {
      return res.status(400).json({
        success: false,
        message: "Only archived materials can be restored.",
      });
    }

    // 3. Restore as a draft
    material.status = "draft";

    await material.save();

    return res.status(200).json({
      success: true,
      message: "Learning material restored successfully as a draft.",
      material,
    });
  } catch (error) {
    console.error("Restore learning material error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to restore learning material.",
    });
  }
};

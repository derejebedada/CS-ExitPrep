
import Module from "../models/Module.js";
import Subject from "../models/Subject.js";
import Theme from "../models/Theme.js";
import Topic from "../models/Topic.js";

// ========================================
// GET MODULES BY SUBJECT
// ========================================

export const getModules = async (req, res) => {
  try {
    const { subjectId } = req.params;

    const subject = await Subject.findOne({
      _id: subjectId,
      isActive: true,
    });

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Active subject not found.",
      });
    }

    const modules = await Module.find({
      subject: subject._id,
      isActive: true,
    }).sort({ order: 1 });

    return res.status(200).json({
      success: true,
      totalModules: modules.length,
      modules,
    });
  } catch (error) {
    console.error("Get modules error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve modules.",
    });
  }
};

// ========================================
// CREATE MODULE
// ========================================

export const createModule = async (req, res) => {
  try {
    const { subjectId, title, description, order } = req.body;

    const subject = await Subject.findOne({
      _id: subjectId,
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

    const existingModule = await Module.findOne({
      subject: subject._id,
      title: title.trim(),
    });

    if (existingModule) {
      return res.status(409).json({
        success: false,
        message: "A module with this title already exists in this subject.",
      });
    }

    const module = await Module.create({
      subject: subject._id,
      theme: theme._id,
      title,
      description: description || "",
      order: order ?? 0,
      isActive: true,
    });

    return res.status(201).json({
      success: true,
      message: "Module created successfully.",
      module,
    });
  } catch (error) {
    console.error("Create module error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A module with this title already exists in this subject.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create module.",
    });
  }
};

// ========================================
// UPDATE MODULE
// ========================================

export const updateModule = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, order } = req.body;

    const module = await Module.findById(id);

    if (!module) {
      return res.status(404).json({
        success: false,
        message: "Module not found.",
      });
    }

    if (!module.isActive) {
      return res.status(400).json({
        success: false,
        message: "Cannot update an archived module.",
      });
    }

    if (title !== undefined) {
      const existingModule = await Module.findOne({
        subject: module.subject,
        title: title.trim(),
        _id: { $ne: module._id },
      });

      if (existingModule) {
        return res.status(409).json({
          success: false,
          message: "A module with this title already exists in this subject.",
        });
      }

      module.title = title;
    }

    if (description !== undefined) {
      module.description = description;
    }

    if (order !== undefined) {
      module.order = order;
    }

    await module.save();

    return res.status(200).json({
      success: true,
      message: "Module updated successfully.",
      module,
    });
  } catch (error) {
    console.error("Update module error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A module with this title already exists in this subject.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update module.",
    });
  }
};

// ========================================
// ARCHIVE MODULE
// ========================================

export const deleteModule = async (req, res) => {
  try {
    const { id } = req.params;

    const module = await Module.findById(id);

    if (!module) {
      return res.status(404).json({
        success: false,
        message: "Module not found.",
      });
    }

    if (!module.isActive) {
      return res.status(400).json({
        success: false,
        message: "Module is already archived.",
      });
    }

    const existingTopics = await Topic.findOne({
      module: module._id,
      isActive: true,
    });

    if (existingTopics) {
      return res.status(409).json({
        success: false,
        message: "Move the topics out of this module before archiving it.",
      });
    }

    module.isActive = false;

    await module.save();

    return res.status(200).json({
      success: true,
      message: "Module archived successfully.",
      module,
    });
  } catch (error) {
    console.error("Delete module error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to archive module.",
    });
  }
};

// ========================================
// RESTORE MODULE
// ========================================

export const restoreModule = async (req, res) => {
  try {
    const { id } = req.params;

    const module = await Module.findById(id);

    if (!module) {
      return res.status(404).json({
        success: false,
        message: "Module not found.",
      });
    }

    if (module.isActive) {
      return res.status(400).json({
        success: false,
        message: "Module is already active.",
      });
    }

    const subject = await Subject.findOne({
      _id: module.subject,
      isActive: true,
    });

    if (!subject) {
      return res.status(400).json({
        success: false,
        message: "Cannot restore module because its subject is archived.",
      });
    }

    module.isActive = true;

    await module.save();

    return res.status(200).json({
      success: true,
      message: "Module restored successfully.",
      module,
    });
  } catch (error) {
    console.error("Restore module error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to restore module.",
    });
  }
};

// ========================================
// ASSIGN TOPIC TO MODULE
// ========================================

export const assignTopicToModule = async (req, res) => {
  try {
    const { id } = req.params;
    const { moduleId } = req.body;

    const topic = await Topic.findOne({
      _id: id,
      isActive: true,
    });

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Active topic not found.",
      });
    }

    // Allow removing a topic from its current module.
    if (moduleId === null) {
      topic.module = null;

      await topic.save();

      return res.status(200).json({
        success: true,
        message: "Topic removed from its module successfully.",
        topic,
      });
    }

    const module = await Module.findOne({
      _id: moduleId,
      isActive: true,
    });

    if (!module) {
      return res.status(404).json({
        success: false,
        message: "Active module not found.",
      });
    }

    // A topic and module must belong to the same subject.
    if (
      topic.subject.toString() !== module.subject.toString()
    ) {
      return res.status(400).json({
        success: false,
        message: "Topic and module must belong to the same subject.",
      });
    }

    // A topic and module must belong to the same theme.
    if (
      topic.theme.toString() !== module.theme.toString()
    ) {
      return res.status(400).json({
        success: false,
        message: "Topic and module must belong to the same theme.",
      });
    }

    topic.module = module._id;

    await topic.save();

    return res.status(200).json({
      success: true,
      message: "Topic assigned to module successfully.",
      topic,
    });
  } catch (error) {
    console.error("Assign topic to module error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to assign topic to module.",
    });
  }
};

import Theme from "../models/Theme.js";
import Subject from "../models/Subject.js";
import Topic from "../models/Topic.js";
import Question from "../models/Question.js";
import Module from "../models/Module.js";

// Get the complete curriculum structure
export const getCurriculum = async (req, res) => {
  try {
    // 1. Get all active themes
    const themes = await Theme.find({
      isActive: true,
    }).sort({ order: 1 });

    // Store the complete curriculum
    const curriculum = [];

    // 2. Loop through each theme
    for (const theme of themes) {
      const subjects = await Subject.find({
        theme: theme._id,
        isActive: true,
      }).sort({ order: 1 });

      // Store subjects with their topics and modules
      const subjectsWithTopics = [];

      // 3. Loop through each subject
      for (const subject of subjects) {
        // Get all active topics belonging to this subject
        const topics = await Topic.find({
          subject: subject._id,
          isActive: true,
        }).sort({ order: 1 });

        // Get all active modules belonging to this subject
        const modules = await Module.find({
          subject: subject._id,
          theme: theme._id,
          isActive: true,
        }).sort({ order: 1 });

        // 4. Attach the assigned topics to their modules
        const modulesWithTopics = modules.map((module) => {
          const assignedTopics = topics.filter(
            (topic) =>
              topic.module && topic.module.toString() === module._id.toString(),
          );

          return {
            ...module.toObject(),
            topics: assignedTopics,
          };
        });

        // 5. Find topics that are not assigned to an active module
        const unassignedTopics = topics.filter((topic) => {
          if (!topic.module) {
            return true;
          }

          return !modules.some(
            (module) => module._id.toString() === topic.module.toString(),
          );
        });

        // 6. Preserve the old topics array for compatibility
        subjectsWithTopics.push({
          ...subject.toObject(),

          // Existing frontend can continue using this
          topics,

          // New module structure
          modules: modulesWithTopics,

          // Topics not yet assigned to a module
          unassignedTopics,
        });
      }

      // 7. Add this theme and its subjects
      curriculum.push({
        ...theme.toObject(),
        subjects: subjectsWithTopics,
      });
    }

    // 8. Send the response
    return res.status(200).json({
      success: true,
      totalThemes: curriculum.length,
      curriculum,
    });
  } catch (error) {
    console.error("Get curriculum error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve curriculum.",
    });
  }
};

// Create a new curriculum topic
export const createTopic = async (req, res) => {
  try {
    const { subjectId, title, description, order } = req.body;

    // Find the selected subject
    const subject = await Subject.findById(subjectId);

    if (!subject || !subject.isActive) {
      return res.status(404).json({
        success: false,
        message: "Active subject not found.",
      });
    }

    // Find the subject's theme
    const theme = await Theme.findById(subject.theme);

    if (!theme || !theme.isActive) {
      return res.status(404).json({
        success: false,
        message: "Active theme not found.",
      });
    }

    // Generate topic slug
    const slug = title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    // Check whether this topic already exists in the subject
    const existingTopic = await Topic.findOne({
      subject: subject._id,
      $or: [{ slug }, { title: title.trim() }],
    });

    if (existingTopic) {
      return res.status(409).json({
        success: false,
        message: "A topic with this title already exists in this subject.",
      });
    }

    // Create the topic
    const topic = await Topic.create({
      subject: subject._id,
      theme: theme._id,
      title,
      slug,
      description: description || "",
      subtopics: [],
      learningOutcomes: [],
      order: order ?? 1,
      isActive: true,
    });

    return res.status(201).json({
      success: true,
      message: "Topic created successfully.",
      topic,
    });
  } catch (error) {
    console.error("Create topic error:", error);

    // Handle MongoDB duplicate-key error
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A topic with this title already exists in this subject.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create topic.",
    });
  }
};

// Update an existing curriculum topic
export const updateTopic = async (req, res) => {
  try {
    // Get the topic ID from the URL
    const { id } = req.params;

    // Get updated information from the request body
    const { title, description, order } = req.body;

    // Find the topic
    const topic = await Topic.findById(id);

    // Check whether the topic exists
    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found.",
      });
    }

    // Update the topic title
    if (title !== undefined) {
      // Generate the new slug
      const newSlug = title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      // Check whether another topic uses this slug in the same subject
      const existingTopic = await Topic.findOne({
        subject: topic.subject,
        _id: { $ne: topic._id },
        $or: [{ slug: newSlug }, { title: title }],
      });

      if (existingTopic) {
        return res.status(409).json({
          success: false,
          message: "A topic with this title already exists in this subject.",
        });
      }

      topic.title = title;
      topic.slug = newSlug;
    }

    // Update the description
    if (description !== undefined) {
      topic.description = description;
    }

    // Update the display order
    if (order !== undefined) {
      topic.order = order;
    }

    // Save changes to MongoDB
    await topic.save();

    return res.status(200).json({
      success: true,
      message: "Topic updated successfully.",
      topic,
    });
  } catch (error) {
    console.error("Update topic error:", error);

    // Handle duplicate topic slug
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A topic with this title already exists in this subject.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update topic.",
    });
  }
};
// Soft delete a curriculum topic
export const deleteTopic = async (req, res) => {
  try {
    // Get the topic ID from the URL
    const { id } = req.params;

    // Find the topic
    const topic = await Topic.findById(id);

    // Check whether the topic exists
    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found.",
      });
    }

    // Check whether the topic is already archived
    if (!topic.isActive) {
      return res.status(400).json({
        success: false,
        message: "Topic is already archived.",
      });
    }

    // or still waiting for curriculum migration
    const existingQuestion = await Question.findOne({
      topicRef: topic._id,
    });

    // Prevent archiving if linked or unmigrated questions exist
    if (existingQuestion) {
      return res.status(409).json({
        success: false,
        message:
          "Cannot archive this topic because linked or unmigrated questions exist. Connect existing questions to the curriculum first.",
      });
    }

    // Prevent archiving if questions exist
    if (existingQuestion) {
      return res.status(409).json({
        success: false,
        message: "Cannot archive this topic because it contains questions.",
      });
    }

    // Prevent archiving if questions exist
    if (existingQuestion) {
      return res.status(409).json({
        success: false,
        message: "Cannot archive this topic because it contains questions.",
      });
    }

    // Archive the topic instead of permanently deleting it
    topic.isActive = false;

    // Save the change in MongoDB
    await topic.save();

    return res.status(200).json({
      success: true,
      message: "Topic archived successfully.",
      topic,
    });
  } catch (error) {
    console.error("Delete topic error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to archive topic.",
    });
  }
};
// Restore an archived curriculum topic
export const restoreTopic = async (req, res) => {
  try {
    const { id } = req.params;

    // Find the topic
    const topic = await Topic.findById(id);

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found.",
      });
    }

    // Check whether the topic is already active
    if (topic.isActive) {
      return res.status(400).json({
        success: false,
        message: "Topic is already active.",
      });
    }

    // Restore the topic
    topic.isActive = true;

    await topic.save();

    return res.status(200).json({
      success: true,
      message: "Topic restored successfully.",
      topic,
    });
  } catch (error) {
    console.error("Restore topic error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to restore topic.",
    });
  }
};
// Add a subtopic to an existing topic
export const addSubtopic = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, order } = req.body;

    // Find the parent topic
    const topic = await Topic.findById(id);

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found.",
      });
    }

    // Prevent adding subtopics to archived topics
    if (!topic.isActive) {
      return res.status(400).json({
        success: false,
        message: "Cannot add a subtopic to an archived topic.",
      });
    }

    // Check the maximum number of subtopics
    if (topic.subtopics.length >= 30) {
      return res.status(400).json({
        success: false,
        message: "A topic cannot have more than 30 subtopics.",
      });
    }

    // Add the new subtopic
    topic.subtopics.push({
      title,
      order: order ?? topic.subtopics.length + 1,
    });

    // Save changes
    await topic.save();

    return res.status(201).json({
      success: true,
      message: "Subtopic added successfully.",
      topic,
    });
  } catch (error) {
    console.error("Add subtopic error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to add subtopic.",
    });
  }
};
// Update an existing subtopic
export const updateSubtopic = async (req, res) => {
  try {
    const { id, index } = req.params;
    const { title, order } = req.body;

    // Find the parent topic
    const topic = await Topic.findById(id);

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found.",
      });
    }

    // Prevent editing archived topics
    if (!topic.isActive) {
      return res.status(400).json({
        success: false,
        message: "Cannot update a subtopic in an archived topic.",
      });
    }

    // Convert the index from URL text to a number
    const subtopicIndex = Number(index);

    // Check whether the index is valid
    if (
      !Number.isInteger(subtopicIndex) ||
      subtopicIndex < 0 ||
      subtopicIndex >= topic.subtopics.length
    ) {
      return res.status(404).json({
        success: false,
        message: "Subtopic not found.",
      });
    }

    // Get the selected subtopic
    const subtopic = topic.subtopics[subtopicIndex];

    // Update its title
    if (title !== undefined) {
      subtopic.title = title;
    }

    // Update its display order
    if (order !== undefined) {
      subtopic.order = order;
    }

    // Save changes
    await topic.save();

    return res.status(200).json({
      success: true,
      message: "Subtopic updated successfully.",
      topic,
    });
  } catch (error) {
    console.error("Update subtopic error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update subtopic.",
    });
  }
};
// Delete a subtopic
export const deleteSubtopic = async (req, res) => {
  try {
    const { id, index } = req.params;

    // Find the parent topic
    const topic = await Topic.findById(id);

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found.",
      });
    }

    // Convert index to a number
    const subtopicIndex = Number(index);

    // Check whether the index is valid
    if (
      !Number.isInteger(subtopicIndex) ||
      subtopicIndex < 0 ||
      subtopicIndex >= topic.subtopics.length
    ) {
      return res.status(404).json({
        success: false,
        message: "Subtopic not found.",
      });
    }

    // Remove the selected subtopic
    topic.subtopics.splice(subtopicIndex, 1);

    // Save changes
    await topic.save();

    return res.status(200).json({
      success: true,
      message: "Subtopic deleted successfully.",
      topic,
    });
  } catch (error) {
    console.error("Delete subtopic error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete subtopic.",
    });
  }
};
// Add a learning outcome to a topic
export const addLearningOutcome = async (req, res) => {
  try {
    const { id } = req.params;
    const { outcome } = req.body;

    // Find the parent topic
    const topic = await Topic.findById(id);

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found.",
      });
    }

    // Prevent editing archived topics
    if (!topic.isActive) {
      return res.status(400).json({
        success: false,
        message: "Cannot add learning outcomes to an archived topic.",
      });
    }

    // Add the learning outcome
    topic.learningOutcomes.push(outcome);

    // Save changes
    await topic.save();

    return res.status(201).json({
      success: true,
      message: "Learning outcome added successfully.",
      topic,
    });
  } catch (error) {
    console.error("Add learning outcome error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to add learning outcome.",
    });
  }
};
// Update a learning outcome
export const updateLearningOutcome = async (req, res) => {
  try {
    const { id, index } = req.params;
    const { outcome } = req.body;

    // 1. Find the topic
    const topic = await Topic.findById(id);

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found.",
      });
    }

    // 2. Prevent editing archived topics
    if (!topic.isActive) {
      return res.status(400).json({
        success: false,
        message: "Cannot update learning outcomes in an archived topic.",
      });
    }

    // 3. Convert index to a number
    const outcomeIndex = Number(index);

    // 4. Check whether the index is valid
    if (
      !Number.isInteger(outcomeIndex) ||
      outcomeIndex < 0 ||
      outcomeIndex >= topic.learningOutcomes.length
    ) {
      return res.status(404).json({
        success: false,
        message: "Learning outcome not found.",
      });
    }

    // 5. Update the learning outcome
    topic.learningOutcomes[outcomeIndex] = outcome;

    // 6. Save changes
    await topic.save();

    return res.status(200).json({
      success: true,
      message: "Learning outcome updated successfully.",
      topic,
    });
  } catch (error) {
    console.error("Update learning outcome error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update learning outcome.",
    });
  }
};
// Delete a learning outcome
export const deleteLearningOutcome = async (req, res) => {
  try {
    const { id, index } = req.params;

    // 1. Find the topic
    const topic = await Topic.findById(id);

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found.",
      });
    }

    // 2. Prevent editing archived topics
    if (!topic.isActive) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete learning outcomes from an archived topic.",
      });
    }

    // 3. Convert index to a number
    const outcomeIndex = Number(index);

    // 4. Check whether the index is valid
    if (
      !Number.isInteger(outcomeIndex) ||
      outcomeIndex < 0 ||
      outcomeIndex >= topic.learningOutcomes.length
    ) {
      return res.status(404).json({
        success: false,
        message: "Learning outcome not found.",
      });
    }

    // 5. Remove the learning outcome
    topic.learningOutcomes.splice(outcomeIndex, 1);

    // 6. Save changes
    await topic.save();

    return res.status(200).json({
      success: true,
      message: "Learning outcome deleted successfully.",
      topic,
    });
  } catch (error) {
    console.error("Delete learning outcome error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete learning outcome.",
    });
  }
};

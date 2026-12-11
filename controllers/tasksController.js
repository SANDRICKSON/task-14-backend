const mongoose = require('mongoose');
const Task = require('../models/Task');
const Project = require('../models/Project');

/**
 * დამხმარე ფუნქცია პროექტის ID-ის და მფლობელობის შესამოწმებლად
 */
const validateProjectReference = async (projectId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    return { status: 400, message: 'პროექტის (project) ID-ის ფორმატი არასწორია.' };
  }
  const existingProject = await Project.findById(projectId);
  if (!existingProject) {
    return { status: 404, message: `პროექტი ID-ით ${projectId} ვერ მოიძებნა.` };
  }
  if (!existingProject.user || existingProject.user.toString() !== userId.toString()) {
    return { status: 403, message: 'წვდომა აკრძალულია. ეს პროექტი სხვა მომხმარებელს ეკუთვნის.' };
  }
  return null;
};

/**
 * 1. GET /api/tasks - ავტორიზებული მომხმარებლის დავალებების მიღება (?project=ID ფილტრით)
 */
const getAllTasks = async (req, res, next) => {
  try {
    const filter = {};

    if (req.query.project) {
      const projectError = await validateProjectReference(req.query.project, req.user._id);
      if (projectError) {
        return res.status(projectError.status).json(projectError);
      }
      filter.project = req.query.project;
    } else {
      const userProjects = await Project.find({ user: req.user._id }).select('_id');
      filter.project = { $in: userProjects.map((p) => p._id) };
    }

    const tasks = await Task.find(filter)
      .populate('project', 'title status')
      .sort({ createdAt: -1 });

    res.status(200).json(tasks);
  } catch (error) {
    next(error);
  }
};

/**
 * 2. GET /api/tasks/:id - კონკრეტული დავალების მიღება ID-ით
 */
const getTaskById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: 400,
        message: 'არასწორი MongoDB ID ფორმატი.'
      });
    }

    const task = await Task.findById(id).populate('project', 'title status user');

    if (!task) {
      return res.status(404).json({
        status: 404,
        message: `დავალება ID-ით ${id} ვერ მოიძებნა.`
      });
    }

    if (!task.project || !task.project.user || task.project.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        status: 403,
        message: 'წვდომა აკრძალულია. ეს დავალება სხვა მომხმარებელს ეკუთვნის.'
      });
    }

    res.status(200).json(task);
  } catch (error) {
    next(error);
  }
};

/**
 * 3. POST /api/tasks - ახალი დავალების დამატება
 */
const createTask = async (req, res, next) => {
  try {
    const { title, description, completed, project } = req.body || {};

    if (!title || !project) {
      return res.status(400).json({
        status: 400,
        message: 'დავალების სათაური (title) და პროექტის ID (project) სავალდებულოა.'
      });
    }

    const projectError = await validateProjectReference(project, req.user._id);
    if (projectError) {
      return res.status(projectError.status).json(projectError);
    }

    const newTask = await Task.create({
      title,
      description: description !== undefined ? description : '',
      completed: completed !== undefined ? completed : false,
      project
    });

    await newTask.populate('project', 'title status');

    res.status(201).json(newTask);
  } catch (error) {
    next(error);
  }
};

/**
 * 4. PUT /api/tasks/:id - არსებული დავალების სრული განახლება
 */
const updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: 400,
        message: 'არასწორი MongoDB ID ფორმატი.'
      });
    }

    const existingTask = await Task.findById(id).populate('project', 'user');
    if (!existingTask) {
      return res.status(404).json({
        status: 404,
        message: `დავალება ID-ით ${id} ვერ მოიძებნა.`
      });
    }

    if (!existingTask.project || !existingTask.project.user || existingTask.project.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        status: 403,
        message: 'წვდომა აკრძალულია. თქვენ არ გაქვთ ამ დავალების შეცვლის უფლება.'
      });
    }

    const { title, description, completed, project } = req.body || {};

    if (!title || !project) {
      return res.status(400).json({
        status: 400,
        message: 'PUT განახლებისთვის დავალების სათაური (title) და პროექტის ID (project) სავალდებულოა.'
      });
    }

    const projectError = await validateProjectReference(project, req.user._id);
    if (projectError) {
      return res.status(projectError.status).json(projectError);
    }

    const updatedTask = await Task.findByIdAndUpdate(
      id,
      {
        title,
        description: description !== undefined ? description : '',
        completed: completed !== undefined ? completed : false,
        project
      },
      { new: true, runValidators: true }
    ).populate('project', 'title status');

    res.status(200).json(updatedTask);
  } catch (error) {
    next(error);
  }
};

/**
 * 5. PATCH /api/tasks/:id - არსებული დავალების ნაწილობრივი განახლება
 */
const patchTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: 400,
        message: 'არასწორი MongoDB ID ფორმატი.'
      });
    }

    const existingTask = await Task.findById(id).populate('project', 'user');
    if (!existingTask) {
      return res.status(404).json({
        status: 404,
        message: `დავალება ID-ით ${id} ვერ მოიძებნა.`
      });
    }

    if (!existingTask.project || !existingTask.project.user || existingTask.project.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        status: 403,
        message: 'წვდომა აკრძალულია. თქვენ არ გაქვთ ამ დავალების შეცვლის უფლება.'
      });
    }

    const { title, description, completed, project } = req.body || {};
    const updates = {};

    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (completed !== undefined) updates.completed = completed;

    if (project !== undefined) {
      const projectError = await validateProjectReference(project, req.user._id);
      if (projectError) {
        return res.status(projectError.status).json(projectError);
      }
      updates.project = project;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        status: 400,
        message: 'განახლებისთვის გთხოვთ მიუთითოთ მინიმუმ ერთი ველი (title, description, completed, project).'
      });
    }

    const updatedTask = await Task.findByIdAndUpdate(
      id,
      updates,
      { new: true, runValidators: true }
    ).populate('project', 'title status');

    res.status(200).json(updatedTask);
  } catch (error) {
    next(error);
  }
};

/**
 * 6. DELETE /api/tasks/:id - დავალების წაშლა
 */
const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: 400,
        message: 'არასწორი MongoDB ID ფორმატი.'
      });
    }

    const existingTask = await Task.findById(id).populate('project', 'user');

    if (!existingTask) {
      return res.status(404).json({
        status: 404,
        message: `დავალება ID-ით ${id} ვერ მოიძებნა.`
      });
    }

    if (!existingTask.project || !existingTask.project.user || existingTask.project.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        status: 403,
        message: 'წვდომა აკრძალულია. თქვენ არ გაქვთ ამ დავალების წაშლის უფლება.'
      });
    }

    const deletedTask = await Task.findByIdAndDelete(id);

    res.status(200).json({
      message: `დავალება ID-ით ${id} წარმატებით წაიშალა.`,
      deletedTask
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  patchTask,
  deleteTask
};

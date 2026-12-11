const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  patchTask,
  deleteTask
} = require('../controllers/tasksController');

// ყველა Task endpoint დაცულია JWT Authentication Middleware-ით
router.use(protect);

// GET /api/tasks - ყველა დავალება | POST /api/tasks - ახალი დავალება
router.route('/')
  .get(getAllTasks)
  .post(createTask);

// GET, PUT, PATCH, DELETE /api/tasks/:id
router.route('/:id')
  .get(getTaskById)
  .put(updateTask)
  .patch(patchTask)
  .delete(deleteTask);

module.exports = router;

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  patchProject,
  deleteProject
} = require('../controllers/projectsController');

// ყველა Project endpoint დაცულია JWT Authentication Middleware-ით
router.use(protect);

// 1. GET /api/projects - ყველა პროექტი | 2. POST /api/projects - ახალი პროექტი
router.route('/')
  .get(getAllProjects)
  .post(createProject);

// 3. GET /api/projects/:id | 4. PUT /api/projects/:id | 5. PATCH /api/projects/:id | 6. DELETE /api/projects/:id
router.route('/:id')
  .get(getProjectById)
  .put(updateProject)
  .patch(patchProject)
  .delete(deleteProject);

module.exports = router;

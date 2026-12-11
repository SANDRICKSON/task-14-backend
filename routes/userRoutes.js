const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  patchUser,
  deleteUser
} = require('../controllers/userController');

// ყველა User endpoint დაცულია JWT Authentication Middleware-ით
router.use(protect);

// GET /api/users - ყველა მომხმარებელი | POST /api/users - ახალი მომხმარებელი
router.route('/')
  .get(getAllUsers)
  .post(createUser);

// GET, PUT, PATCH, DELETE /api/users/:id
router.route('/:id')
  .get(getUserById)
  .put(updateUser)
  .patch(patchUser)
  .delete(deleteUser);

module.exports = router;

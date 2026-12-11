const express = require('express');
const router = express.Router();
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// POST /api/auth/register - მომხმარებლის რეგისტრაცია
router.post('/register', register);

// POST /api/auth/login - მომხმარებლის ავტორიზაცია
router.post('/login', login);

// GET /api/auth/me - ავტორიზებული მომხმარებლის პროფილი
router.get('/me', protect, getMe);

module.exports = router;

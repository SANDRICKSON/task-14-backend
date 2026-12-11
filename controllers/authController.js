const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const SALT_ROUNDS = 10;

/**
 * მომხმარებლის უსაფრთხო ობიექტის ფორმირება (პაროლის გარეშე)
 */
const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt
});

/**
 * POST /api/auth/register - ახალი მომხმარებლის რეგისტრაცია
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, confirmPassword } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({
        status: 400,
        message: 'სახელი (name), ელ-ფოსტა (email) და პაროლი (password) სავალდებულოა.'
      });
    }

    const trimmedName = String(name).trim();
    const normalizedEmail = String(email).trim().toLowerCase();

    if (trimmedName.length < 2) {
      return res.status(400).json({
        status: 400,
        message: 'სახელი უნდა შედგებოდეს მინიმუმ 2 სიმბოლოსგან.'
      });
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        status: 400,
        message: 'გთხოვთ მიუთითოთ ვალიდური ელ-ფოსტის მისამართი.'
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        status: 400,
        message: 'პაროლი უნდა შედგებოდეს მინიმუმ 8 სიმბოლოსგან.'
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        status: 400,
        message: 'პაროლები არ ემთხვევა.'
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        status: 409,
        message: 'ამ ელ-ფოსტით მომხმარებელი უკვე არსებობს.'
      });
    }

    const hashedPassword = await bcrypt.hash(String(password), SALT_ROUNDS);

    const newUser = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      password: hashedPassword
    });

    return res.status(201).json({
      message: 'მომხმარებელი წარმატებით დარეგისტრირდა.',
      user: sanitizeUser(newUser)
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/login - მომხმარებლის ავტორიზაცია და JWT Token-ის გენერაცია
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        status: 400,
        message: 'ელ-ფოსტა (email) და პაროლი (password) სავალდებულოა.'
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      return res.status(401).json({
        status: 401,
        message: 'არასწორი ელ-ფოსტა ან პაროლი.'
      });
    }

    const isPasswordValid = await bcrypt.compare(String(password), user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        status: 401,
        message: 'არასწორი ელ-ფოსტა ან პაროლი.'
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        status: 500,
        message: 'სერვერის კონფიგურაციის შეცდომა: JWT_SECRET არ არის განსაზღვრული.'
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
        name: user.name
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    return res.status(200).json({
      message: 'ავტორიზაცია წარმატებით დასრულდა.',
      token,
      user: sanitizeUser(user)
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/auth/me - მიმდინარე ავტორიზებული მომხმარებლის მონაცემები
 */
const getMe = async (req, res) => {
  return res.status(200).json({
    user: sanitizeUser(req.user)
  });
};

module.exports = {
  register,
  login,
  getMe
};

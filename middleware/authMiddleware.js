const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * JWT Authentication Middleware
 * ამოწმებს Authorization Header-ში გადმოცემულ Bearer Token-ს
 * და ვალიდურობის შემთხვევაში req.user-ში ინახავს მომხმარებლის მონაცემებს.
 */
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        status: 401,
        message: 'წვდომა აკრძალულია. Authorization Bearer ტოკენი არ არის მოწოდებული.'
      });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({
        status: 401,
        message: 'წვდომა აკრძალულია. ტოკენი ცარიელია.'
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        status: 500,
        message: 'სერვერის კონფიგურაციის შეცდომა: JWT_SECRET არ არის განსაზღვრული.'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        status: 401,
        message: 'ტოკენთან დაკავშირებული მომხმარებელი აღარ არსებობს.'
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        status: 401,
        message: 'ტოკენს ვადა გაუვიდა. გთხოვთ გაიაროთ ავტორიზაცია ხელახლა.'
      });
    }

    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        status: 401,
        message: 'არასწორი JWT ტოკენი.'
      });
    }

    return next(error);
  }
};

module.exports = { protect };

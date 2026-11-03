const express = require('express');
const rateLimit = require('express-rate-limit');
const { signup, login, me } = require('../controllers/authController');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Slows down password guessing
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  message: { message: 'Too many attempts. Please try again later.' },
});

router.post('/signup', authLimiter, signup);
router.post('/login', authLimiter, login);
router.get('/me', requireAuth, me);

// TEMPORARY test route to prove role-based access works. Remove on Day 10.
router.get('/admin-check', requireAuth, requireRole('admin'), (req, res) => {
  res.json({ message: 'You are an admin' });
});

module.exports = router;

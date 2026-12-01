const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Coordinator = require('../models/Coordinator');
const { validateStudentId } = require('../utils/studentId');

function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
}

function publicUser(u) {
  return {
    id: u._id,
    role: u.role,
    name: u.name,
    email: u.email,
    studentId: u.studentId,
    branchCode: u.branchCode,
    specialization: u.specialization,
  };
}

exports.signup = async (req, res, next) => {
  try {
    const { name, studentId, password, email } = req.body || {};
    const errors = [];

    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
      errors.push('Name must be 2 to 100 characters');
    }
    const idCheck = validateStudentId(studentId);
    if (!idCheck.valid) errors.push(idCheck.message);
    if (email !== undefined && email !== '' && (typeof email !== 'string' || email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))) errors.push('Enter a valid email address');
    if (
      typeof password !== 'string' || password.length < 8 || password.length > 72 ||
      !/[A-Za-z]/.test(password) || !/\d/.test(password)
    ) {
      errors.push('Password must be 8 to 72 characters with at least one letter and one number');
    }
    if (errors.length) return res.status(400).json({ message: 'Validation failed', errors });

    const coordinator = await Coordinator.findOne({ branchCode: idCheck.branchCode, isActive: true });
    if (!coordinator) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: ['This branch is not registered yet. Please contact the administrator.'],
      });
    }

    if (await User.findOne({ studentId: idCheck.studentId })) {
      return res.status(409).json({ message: 'An account with this student ID already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    // Role is fixed to "student" here. Anything the client sends as "role" is ignored.
    const user = await User.create({
      role: 'student',
      name: name.trim(),
      studentId: idCheck.studentId,
      admissionYear: idCheck.admissionYear,
      branchCode: idCheck.branchCode,
      contactEmail: typeof email === 'string' && email.trim() ? email.trim().toLowerCase() : undefined,
      passwordHash,
    });

    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'An account with this student ID already exists' });
    }
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { identifier, password } = req.body || {};
    // Only plain strings are accepted. This blocks NoSQL injection like {"$ne": ""}.
    if (typeof identifier !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Identifier and password are required' });
    }

    const id = identifier.trim().toLowerCase();
    const user = await User.findOne({ $or: [{ studentId: id }, { email: id }] }).select('+passwordHash');

    const ok = user && user.isActive && (await bcrypt.compare(password, user.passwordHash));
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
};

exports.me = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
};




const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Coordinator = require('../models/Coordinator');
const Setting = require('../models/Setting');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s]{7,20}$/;
const BRANCH_RE = /^[a-z]{2,5}$/;
const PASSWORD_MSG = 'Password must be 8 to 72 characters with at least one letter and one number';

const isStr = (v, min, max) => typeof v === 'string' && v.trim().length >= min && v.trim().length <= max;
const isEmail = (v) => typeof v === 'string' && v.length <= 120 && EMAIL_RE.test(v.trim());
const isPhone = (v) => typeof v === 'string' && PHONE_RE.test(v.trim());
const goodPassword = (p) =>
  typeof p === 'string' && p.length >= 8 && p.length <= 72 && /[A-Za-z]/.test(p) && /\d/.test(p);
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const bad = (res, errors) => res.status(400).json({ message: 'Validation failed', errors });
const isDup = (err) => err && err.code === 11000;

function userView(u) {
  return {
    id: u._id, role: u.role, name: u.name, email: u.email, studentId: u.studentId,
    branchCode: u.branchCode, specialization: u.specialization, phone: u.phone, contactEmail: u.contactEmail,
    isActive: u.isActive, createdAt: u.createdAt,
  };
}

function coordView(c, studentCount) {
  return {
    id: c._id, name: c.name, email: c.email, phone: c.phone, branchCode: c.branchCode,
    department: c.department, isActive: c.isActive, studentCount: studentCount || 0,
  };
}

// ---------- Overview ----------
exports.stats = async (req, res, next) => {
  try {
    const [students, activeStudents, doctors, coordinators] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'student', isActive: true }),
      User.countDocuments({ role: 'doctor' }),
      Coordinator.countDocuments({ isActive: true }),
    ]);
    res.json({ students, activeStudents, doctors, coordinators });
  } catch (err) { next(err); }
};

// ---------- Users (students and doctors only) ----------
exports.listUsers = async (req, res, next) => {
  try {
    const { role, q } = req.query;
    const filter = { role: { $in: ['student', 'doctor'] } };
    if (role === 'student' || role === 'doctor') filter.role = role;
    if (typeof q === 'string' && q.trim()) {
      const rx = new RegExp(escapeRegex(q.trim().slice(0, 50)), 'i');
      filter.$or = [{ name: rx }, { studentId: rx }, { email: rx }];
    }
    const users = await User.find(filter).sort({ name: 1 }).limit(200);
    res.json({ users: users.map(userView) });
  } catch (err) { next(err); }
};

exports.createDoctor = async (req, res, next) => {
  try {
    const b = req.body || {};
    const errors = [];
    if (!isStr(b.name, 2, 100)) errors.push('Name must be 2 to 100 characters');
    if (!isEmail(b.email)) errors.push('A valid email is required');
    if (!goodPassword(b.password)) errors.push(PASSWORD_MSG);
    if (b.specialization && !isStr(b.specialization, 2, 80)) errors.push('Specialization must be 2 to 80 characters');
    if (b.phone && !isPhone(b.phone)) errors.push('Phone must be 7 to 20 digits');
    if (errors.length) return bad(res, errors);

    const user = await User.create({
      role: 'doctor',
      name: b.name.trim(),
      email: b.email.trim().toLowerCase(),
      specialization: b.specialization ? b.specialization.trim() : undefined,
      phone: b.phone ? b.phone.trim() : undefined,
      passwordHash: await bcrypt.hash(b.password, 10),
    });
    res.status(201).json({ user: userView(user) });
  } catch (err) {
    if (isDup(err)) return res.status(409).json({ message: 'This email is already in use' });
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid user id' });

    // Only students and doctors can be edited here. Admin accounts are not reachable.
    const user = await User.findOne({ _id: id, role: { $in: ['student', 'doctor'] } }).select('+passwordHash');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const b = req.body || {};
    const errors = [];

    if (b.name !== undefined) {
      if (isStr(b.name, 2, 100)) user.name = b.name.trim();
      else errors.push('Name must be 2 to 100 characters');
    }
    if (b.phone !== undefined) {
      if (b.phone === '') user.phone = '';
      else if (isPhone(b.phone)) user.phone = b.phone.trim();
      else errors.push('Phone must be 7 to 20 digits');
    }
    if (user.role === 'doctor') {
      if (b.email !== undefined) {
        if (isEmail(b.email)) user.email = b.email.trim().toLowerCase();
        else errors.push('A valid email is required');
      }
      if (b.specialization !== undefined) {
        if (b.specialization === '') user.specialization = '';
        else if (isStr(b.specialization, 2, 80)) user.specialization = b.specialization.trim();
        else errors.push('Specialization must be 2 to 80 characters');
      }
    }
    if (user.role === 'student' && b.contactEmail !== undefined) {
      if (b.contactEmail === '') user.contactEmail = '';
      else if (isEmail(b.contactEmail)) user.contactEmail = b.contactEmail.trim().toLowerCase();
      else errors.push('A valid email is required');
    }
    if (user.role === 'student' && b.branchCode !== undefined) {
      // Lets the admin fix a branch change; the new branch must have an active coordinator
      const code = typeof b.branchCode === 'string' ? b.branchCode.trim().toLowerCase() : '';
      const ok = BRANCH_RE.test(code) && (await Coordinator.findOne({ branchCode: code, isActive: true }));
      if (ok) user.branchCode = code;
      else errors.push('Branch code must match an active coordinator branch');
    }
    if (b.isActive !== undefined) {
      if (typeof b.isActive === 'boolean') user.isActive = b.isActive;
      else errors.push('isActive must be true or false');
    }
    if (b.password !== undefined && b.password !== '') {
      if (goodPassword(b.password)) user.passwordHash = await bcrypt.hash(b.password, 10);
      else errors.push(PASSWORD_MSG);
    }
    if (errors.length) return bad(res, errors);

    await user.save();
    res.json({ user: userView(user) });
  } catch (err) {
    if (isDup(err)) return res.status(409).json({ message: 'This email is already in use' });
    next(err);
  }
};

// ---------- Coordinators (departments) ----------
exports.listCoordinators = async (req, res, next) => {
  try {
    const [list, counts] = await Promise.all([
      Coordinator.find().sort({ branchCode: 1 }),
      User.aggregate([{ $match: { role: 'student' } }, { $group: { _id: '$branchCode', n: { $sum: 1 } } }]),
    ]);
    const byBranch = Object.fromEntries(counts.map((c) => [c._id, c.n]));
    res.json({ coordinators: list.map((c) => coordView(c, byBranch[c.branchCode])) });
  } catch (err) { next(err); }
};

exports.createCoordinator = async (req, res, next) => {
  try {
    const b = req.body || {};
    const code = typeof b.branchCode === 'string' ? b.branchCode.trim().toLowerCase() : '';
    const errors = [];
    if (!BRANCH_RE.test(code)) errors.push('Branch code must be 2 to 5 letters, for example bit');
    if (!isStr(b.name, 2, 100)) errors.push('Coordinator name must be 2 to 100 characters');
    if (!isEmail(b.email)) errors.push('A valid coordinator email is required');
    if (!isStr(b.department, 2, 100)) errors.push('Department must be 2 to 100 characters');
    if (b.phone && !isPhone(b.phone)) errors.push('Phone must be 7 to 20 digits');
    if (errors.length) return bad(res, errors);

    const c = await Coordinator.create({
      name: b.name.trim(), email: b.email.trim().toLowerCase(),
      phone: b.phone ? b.phone.trim() : undefined,
      branchCode: code, department: b.department.trim(),
    });
    res.status(201).json({ coordinator: coordView(c, 0) });
  } catch (err) {
    if (isDup(err)) return res.status(409).json({ message: 'A coordinator for this branch already exists' });
    next(err);
  }
};

exports.updateCoordinator = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid id' });
    const c = await Coordinator.findById(id);
    if (!c) return res.status(404).json({ message: 'Coordinator not found' });

    const b = req.body || {};
    const errors = [];
    if (b.name !== undefined) {
      if (isStr(b.name, 2, 100)) c.name = b.name.trim(); else errors.push('Coordinator name must be 2 to 100 characters');
    }
    if (b.email !== undefined) {
      if (isEmail(b.email)) c.email = b.email.trim().toLowerCase(); else errors.push('A valid coordinator email is required');
    }
    if (b.department !== undefined) {
      if (isStr(b.department, 2, 100)) c.department = b.department.trim(); else errors.push('Department must be 2 to 100 characters');
    }
    if (b.phone !== undefined) {
      if (b.phone === '') c.phone = '';
      else if (isPhone(b.phone)) c.phone = b.phone.trim();
      else errors.push('Phone must be 7 to 20 digits');
    }
    if (b.isActive !== undefined) {
      if (typeof b.isActive === 'boolean') c.isActive = b.isActive; else errors.push('isActive must be true or false');
    }
    // branchCode is intentionally not editable: notices are routed by it
    if (errors.length) return bad(res, errors);

    await c.save();
    res.json({ coordinator: coordView(c, 0) });
  } catch (err) { next(err); }
};

// ---------- Settings (allow-list with a rule per key) ----------
const SETTING_RULES = {
  clinicName: {
    check: (v) => isStr(v, 2, 100), clean: (v) => v.trim(),
    msg: 'Clinic name must be 2 to 100 characters',
  },
  slotMinutes: {
    check: (v) => Number.isInteger(v) && v >= 5 && v <= 60 && v % 5 === 0, clean: (v) => v,
    msg: 'Slot length must be a whole number of minutes from 5 to 60, in steps of 5',
  },
  emergencyContact: {
    check: (v) => typeof v === 'string' && v.trim().length <= 100, clean: (v) => v.trim(),
    msg: 'Emergency contact must be at most 100 characters',
  },
};
const SETTING_DEFAULTS = { clinicName: 'College Dispensary', slotMinutes: 15, emergencyContact: '' };

exports.getSettings = async (req, res, next) => {
  try {
    const rows = await Setting.find({ key: { $in: Object.keys(SETTING_RULES) } });
    const settings = { ...SETTING_DEFAULTS };
    rows.forEach((r) => { settings[r.key] = r.value; });
    res.json({ settings, studentIdFormat: process.env.STUDENT_ID_REGEX || '' });
  } catch (err) { next(err); }
};

exports.setSetting = async (req, res, next) => {
  try {
    const key = req.params.key;
    if (!Object.prototype.hasOwnProperty.call(SETTING_RULES, key)) {
      return res.status(400).json({ message: 'Unknown setting' });
    }
    const rule = SETTING_RULES[key];
    const value = (req.body || {}).value;
    if (!rule.check(value)) return res.status(400).json({ message: 'Validation failed', errors: [rule.msg] });

    let row = await Setting.findOne({ key });
    if (!row) row = new Setting({ key });
    row.value = rule.clean(value);
    await row.save();
    res.json({ key, value: row.value });
  } catch (err) { next(err); }
};



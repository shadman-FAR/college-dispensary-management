const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const mongoose = require('mongoose');
const Setting = require('./models/Setting');

const app = express();

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: { 'upgrade-insecure-requests': null },
  },
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/api/health', (req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({ status: 'ok', database: states[mongoose.connection.readyState] });
});

// Public settings for the login page. Falls back to defaults if the DB is unavailable.
app.get('/api/config', async (req, res) => {
  const config = {
    clinicName: 'College Dispensary',
    emergencyContact: '',
    studentIdPattern: process.env.STUDENT_ID_REGEX || '^20\\d{2}[a-z]{2,5}\\d{3}$',
    studentIdExample: '2023bit018',
  };
  try {
    if (mongoose.connection.readyState === 1) {
      const rows = await Setting.find({ key: { $in: ['clinicName', 'emergencyContact'] } });
      rows.forEach((r) => { if (typeof r.value === 'string' && r.value) config[r.key] = r.value; });
    }
  } catch (err) { /* keep defaults */ }
  res.json(config);
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/doctor', require('./routes/doctor'));
app.use('/api/student', require('./routes/student'));
app.use('/api/coordinator', require('./routes/coordinator'));

app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.status ? err.message : 'Server error' });
});

module.exports = app;



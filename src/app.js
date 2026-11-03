const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const mongoose = require('mongoose');

const app = express();

// Helmet adds security headers. Default CSP blocks inline scripts.
// upgrade-insecure-requests is turned off because we run on http://localhost.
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

// Public settings the login page needs (the ID format comes from .env)
app.get('/api/config', (req, res) => {
  res.json({
    clinicName: 'College Dispensary',
    studentIdPattern: process.env.STUDENT_ID_REGEX || '^20\\d{2}[a-z]{2,5}\\d{3}$',
    studentIdExample: '2023bit018',
  });
});

app.use('/api/auth', require('./routes/auth'));

app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.status ? err.message : 'Server error' });
});

module.exports = app;

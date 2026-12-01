const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const c = require('../controllers/studentController');
const care = require('../controllers/careController');
const sc = require('../controllers/scheduleController');

const router = express.Router();
router.use(requireAuth, requireRole('student'));

router.get('/doctors', c.listDoctors);
router.get('/slots', c.listSlots);
router.get('/doctor-slots', sc.studentDaySlots);
router.post('/appointments', c.book);
router.get('/appointments', c.listMine);
router.patch('/appointments/:id/cancel', c.cancel);
router.get('/history', c.history);
router.get('/notices', care.studentNotices);

module.exports = router;

const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const c = require('../controllers/studentController');

const router = express.Router();
router.use(requireAuth, requireRole('student'));

router.get('/doctors', c.listDoctors);
router.get('/slots', c.listSlots);
router.post('/appointments', c.book);
router.get('/appointments', c.listMine);
router.patch('/appointments/:id/cancel', c.cancel);
router.get('/history', c.history);

module.exports = router;

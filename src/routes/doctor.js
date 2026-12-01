const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const c = require('../controllers/doctorController');
const care = require('../controllers/careController');
const sc = require('../controllers/scheduleController');

const router = express.Router();
router.use(requireAuth, requireRole('doctor'));

router.get('/slots', c.listSlots);
router.get('/slots/day', sc.doctorDaySlots);
router.post('/slots', c.createSlots);
router.delete('/slots/:id', c.deleteSlot);
router.get('/appointments', c.listAppointments);

router.post('/appointments/:id/consultation', care.consult);
router.get('/students/:id/history', care.studentHistory);
router.post('/notices', care.sendNotice);
router.get('/notices', care.listDoctorNotices);
router.get('/leaves', sc.myLeaves);
router.post('/leaves', sc.requestLeave);
router.patch('/leaves/:id/cancel', sc.cancelLeave);

module.exports = router;


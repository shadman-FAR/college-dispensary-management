const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const c = require('../controllers/doctorController');
const care = require('../controllers/careController');

const router = express.Router();
router.use(requireAuth, requireRole('doctor'));

router.get('/slots', c.listSlots);
router.post('/slots', c.createSlots);
router.delete('/slots/:id', c.deleteSlot);
router.get('/appointments', c.listAppointments);
router.patch('/appointments/:id/decision', c.decide);
router.post('/appointments/:id/consultation', care.consult);
router.get('/students/:id/history', care.studentHistory);
router.post('/notices', care.sendNotice);
router.get('/notices', care.listDoctorNotices);

module.exports = router;

const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const c = require('../controllers/doctorController');

const router = express.Router();
router.use(requireAuth, requireRole('doctor'));

router.get('/slots', c.listSlots);
router.post('/slots', c.createSlots);
router.delete('/slots/:id', c.deleteSlot);
router.get('/appointments', c.listAppointments);
router.patch('/appointments/:id/decision', c.decide);

module.exports = router;

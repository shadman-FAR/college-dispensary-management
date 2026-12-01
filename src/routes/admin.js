const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const c = require('../controllers/adminController');

const router = express.Router();

// Every admin route needs a valid login AND the admin role
router.use(requireAuth, requireRole('admin'));

router.get('/stats', c.stats);
router.get('/users', c.listUsers);
router.post('/users', c.createDoctor);
router.patch('/users/:id', c.updateUser);
router.get('/coordinators', c.listCoordinators);
router.post('/coordinators', c.createCoordinator);
router.patch('/coordinators/:id', c.updateCoordinator);
router.get('/settings', c.getSettings);
router.get('/leaves', require('../controllers/scheduleController').adminLeaves);
router.patch('/leaves/:id/decision', require('../controllers/scheduleController').decideLeave);
router.put('/settings/:key', c.setSetting);

module.exports = router;


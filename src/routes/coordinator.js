const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const care = require('../controllers/careController');

const router = express.Router();
router.use(requireAuth, requireRole('coordinator'));

router.get('/notices', care.coordinatorNotices);
router.patch('/notices/:id/acknowledge', care.acknowledge);

module.exports = router;

const express = require('express');
const { protect } = require('../middleware/auth');
const {
  getNotifications,
  markAllRead,
  getUnreadCount,
} = require('../controllers/notificationController');

const router = express.Router();

router.get('/', protect, getNotifications);
router.put('/read-all', protect, markAllRead);
router.get('/unread-count', protect, getUnreadCount);

module.exports = router;

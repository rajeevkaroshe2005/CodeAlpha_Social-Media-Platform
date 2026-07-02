const Notification = require('../models/Notification');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/notifications
 * Cursor-based pagination, newest first.
 */
const getNotifications = asyncHandler(async (req, res) => {
  const { cursor, limit = 20 } = req.query;
  const limitNum = Math.min(parseInt(limit, 10) || 20, 50);

  const query = { recipient: req.user._id };
  if (cursor) {
    query._id = { $lt: cursor };
  }

  const notifications = await Notification.find(query)
    .sort({ _id: -1 })
    .limit(limitNum + 1);

  const hasMore = notifications.length > limitNum;
  if (hasMore) notifications.pop();

  res.status(200).json({
    status: 'success',
    data: notifications,
    hasMore,
  });
});

/**
 * PUT /api/notifications/read-all
 */
const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipient: req.user._id, isRead: false },
    { isRead: true }
  );

  res.status(200).json({
    status: 'success',
    message: 'All notifications marked as read.',
  });
});

/**
 * GET /api/notifications/unread-count
 */
const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({
    recipient: req.user._id,
    isRead: false,
  });

  res.status(200).json({
    status: 'success',
    data: { unreadCount: count },
  });
});

module.exports = {
  getNotifications,
  markAllRead,
  getUnreadCount,
};

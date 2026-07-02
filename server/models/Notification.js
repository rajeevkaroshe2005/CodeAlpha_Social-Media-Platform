const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Recipient is required'],
    index: true,
  },
  type: {
    type: String,
    enum: {
      values: ['follow', 'like', 'comment'],
      message: 'Notification type must be follow, like, or comment',
    },
    required: [true, 'Notification type is required'],
  },
  isRead: {
    type: Boolean,
    default: false,
  },
  data: {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    actorUsername: String,
    actorAvatar: String,
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    preview: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

/* ---------- Indexes ---------- */
// All notifications for a user, newest first (default feed)
notificationSchema.index({ recipient: 1, createdAt: -1 });
// Unread notifications for a user, newest first (badge count / unread feed)
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;

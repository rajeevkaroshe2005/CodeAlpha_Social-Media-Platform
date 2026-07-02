const mongoose = require('mongoose');

const likeSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required'],
  },
  post: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    required: [true, 'Post is required'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

/* ---------- Indexes ---------- */
// Compound unique index prevents duplicate likes
likeSchema.index({ user: 1, post: 1 }, { unique: true });
// Speeds up "get all likes for a post" queries
likeSchema.index({ post: 1 });

const Like = mongoose.model('Like', likeSchema);

module.exports = Like;

const mongoose = require('mongoose');

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Author is required'],
    },
    authorSnapshot: {
      username: { type: String },
      displayName: { type: String },
      avatar: { type: String },
    },
    caption: {
      type: String,
      default: '',
      maxlength: [2200, 'Caption cannot exceed 2200 characters'],
    },
    image: {
      type: String,
      default: '',
    },
    stats: {
      likeCount: { type: Number, default: 0 },
      commentCount: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
  }
);

/* ---------- Indexes ---------- */
// Efficient user profile feed: posts by a specific author sorted by newest first
postSchema.index({ author: 1, createdAt: -1 });
// Global trending / timeline queries
postSchema.index({ createdAt: -1 });

const Post = mongoose.model('Post', postSchema);

module.exports = Post;

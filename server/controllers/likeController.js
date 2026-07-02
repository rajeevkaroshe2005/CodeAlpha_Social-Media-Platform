const Like = require('../models/Like');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getIO } = require('../utils/socketManager');

/**
 * POST /api/likes/:postId
 */
const likePost = asyncHandler(async (req, res) => {
  const { postId } = req.params;

  const post = await Post.findById(postId);
  if (!post) {
    throw new AppError('Post not found.', 404);
  }

  // Idempotent: check if already liked
  const existing = await Like.findOne({ user: req.user._id, post: postId });
  if (existing) {
    return res.status(200).json({
      status: 'success',
      message: 'Post already liked.',
      data: { likeCount: post.stats.likeCount },
    });
  }

  // Create like
  await Like.create({ user: req.user._id, post: postId });

  // Increment post likeCount
  const updatedPost = await Post.findByIdAndUpdate(
    postId,
    { $inc: { 'stats.likeCount': 1 } },
    { new: true }
  );

  // Notification — only if liking someone else's post
  if (post.author.toString() !== req.user._id.toString()) {
    const notification = await Notification.create({
      recipient: post.author,
      type: 'like',
      data: {
        actorId: req.user._id,
        actorUsername: req.user.username,
        actorAvatar: req.user.avatar,
        resourceId: post._id,
        preview: post.caption ? post.caption.substring(0, 100) : '',
      },
    });

    try {
      getIO().to(post.author.toString()).emit('notification', notification);
    } catch (_) {
      /* Socket not initialised — silently ignore */
    }
  }

  res.status(200).json({
    status: 'success',
    data: { likeCount: updatedPost.stats.likeCount },
  });
});

/**
 * DELETE /api/likes/:postId
 */
const unlikePost = asyncHandler(async (req, res) => {
  const { postId } = req.params;

  const deleted = await Like.findOneAndDelete({
    user: req.user._id,
    post: postId,
  });

  if (!deleted) {
    throw new AppError('You have not liked this post.', 400);
  }

  // Decrement post likeCount
  const updatedPost = await Post.findByIdAndUpdate(
    postId,
    { $inc: { 'stats.likeCount': -1 } },
    { new: true }
  );

  res.status(200).json({
    status: 'success',
    data: { likeCount: updatedPost.stats.likeCount },
  });
});

/**
 * GET /api/likes/:postId
 */
const getLikeStatus = asyncHandler(async (req, res) => {
  const { postId } = req.params;

  const post = await Post.findById(postId).select('stats.likeCount');
  if (!post) {
    throw new AppError('Post not found.', 404);
  }

  const like = await Like.findOne({ user: req.user._id, post: postId });

  res.status(200).json({
    status: 'success',
    data: {
      isLiked: !!like,
      likeCount: post.stats.likeCount,
    },
  });
});

module.exports = {
  likePost,
  unlikePost,
  getLikeStatus,
};

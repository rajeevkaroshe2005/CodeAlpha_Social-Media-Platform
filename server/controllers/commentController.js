const Comment = require('../models/Comment');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getIO } = require('../utils/socketManager');

/**
 * POST /api/comments/:postId
 */
const addComment = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  const { text } = req.body;

  const post = await Post.findById(postId);
  if (!post) {
    throw new AppError('Post not found.', 404);
  }

  // Create comment
  const comment = await Comment.create({
    author: req.user._id,
    post: postId,
    text,
  });

  // Increment post commentCount
  await Post.findByIdAndUpdate(postId, {
    $inc: { 'stats.commentCount': 1 },
  });

  // Notification — only if commenting on someone else's post
  if (post.author.toString() !== req.user._id.toString()) {
    const notification = await Notification.create({
      recipient: post.author,
      type: 'comment',
      data: {
        actorId: req.user._id,
        actorUsername: req.user.username,
        actorAvatar: req.user.avatar,
        resourceId: post._id,
        preview: text.substring(0, 100),
      },
    });

    try {
      getIO().to(post.author.toString()).emit('notification', notification);
    } catch (_) {
      /* Socket not initialised — silently ignore */
    }
  }

  // Populate author for response
  await comment.populate('author', 'username displayName avatar');

  res.status(201).json({
    status: 'success',
    data: { comment },
  });
});

/**
 * GET /api/comments/:postId
 */
const getComments = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  const { cursor, limit = 20 } = req.query;
  const limitNum = Math.min(parseInt(limit, 10) || 20, 50);

  const query = { post: postId };
  if (cursor) {
    query._id = { $lt: cursor };
  }

  const comments = await Comment.find(query)
    .sort({ _id: -1 })
    .limit(limitNum + 1)
    .populate('author', 'username displayName avatar');

  const hasMore = comments.length > limitNum;
  if (hasMore) comments.pop();

  res.status(200).json({
    status: 'success',
    data: comments,
    hasMore,
  });
});

/**
 * DELETE /api/comments/:commentId
 */
const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.commentId);

  if (!comment) {
    throw new AppError('Comment not found.', 404);
  }

  // Verify ownership
  if (comment.author.toString() !== req.user._id.toString()) {
    throw new AppError('You are not authorised to delete this comment.', 403);
  }

  await Comment.findByIdAndDelete(comment._id);

  // Decrement post commentCount
  await Post.findByIdAndUpdate(comment.post, {
    $inc: { 'stats.commentCount': -1 },
  });

  res.status(200).json({
    status: 'success',
    message: 'Comment deleted successfully.',
  });
});

module.exports = {
  addComment,
  getComments,
  deleteComment,
};

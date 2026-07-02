const Post = require('../models/Post');
const Follow = require('../models/Follow');
const Like = require('../models/Like');
const Comment = require('../models/Comment');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/* ========================================================================
   Create
   ======================================================================== */

/**
 * POST /api/posts
 */
const createPost = asyncHandler(async (req, res) => {
  const { caption } = req.body;

  const postData = {
    author: req.user._id,
    authorSnapshot: {
      username: req.user.username,
      displayName: req.user.displayName,
      avatar: req.user.avatar,
    },
    caption: caption || '',
  };

  // Attach uploaded image if present
  if (req.file) {
    postData.image = `/uploads/${req.file.filename}`;
  }

  const post = await Post.create(postData);

  // Increment user postsCount
  await User.findByIdAndUpdate(req.user._id, {
    $inc: { 'stats.postsCount': 1 },
  });

  // Populate author for the response
  await post.populate('author', 'username displayName avatar');

  res.status(201).json({
    status: 'success',
    data: { post },
  });
});

/* ========================================================================
   Feed
   ======================================================================== */

/**
 * GET /api/posts/feed
 * Cursor-based pagination using _id.
 */
const getFeed = asyncHandler(async (req, res) => {
  const { cursor, limit = 20 } = req.query;
  const limitNum = Math.min(parseInt(limit, 10) || 20, 50);

  // Get users current user follows
  const followDocs = await Follow.find({ follower: req.user._id }).select(
    'following'
  );
  const followingIds = followDocs.map((f) => f.following);

  // Include own posts in the feed
  const authorIds = [req.user._id, ...followingIds];

  const query = { author: { $in: authorIds } };
  if (cursor) {
    query._id = { $lt: cursor };
  }

  const posts = await Post.find(query)
    .sort({ _id: -1 })
    .limit(limitNum + 1)
    .populate('author', 'username displayName avatar');

  const hasMore = posts.length > limitNum;
  if (hasMore) posts.pop();

  // Check which posts the current user has liked
  if (posts.length > 0) {
    const postIds = posts.map((p) => p._id);
    const likes = await Like.find({
      user: req.user._id,
      post: { $in: postIds },
    }).select('post');

    const likedPostIds = new Set(likes.map((l) => l.post.toString()));

    const postsWithLikeStatus = posts.map((p) => ({
      ...p.toJSON(),
      isLiked: likedPostIds.has(p._id.toString()),
    }));

    return res.status(200).json({
      status: 'success',
      data: postsWithLikeStatus,
      hasMore,
    });
  }

  res.status(200).json({
    status: 'success',
    data: [],
    hasMore: false,
  });
});

/* ========================================================================
   Trending
   ======================================================================== */

/**
 * GET /api/posts/trending
 */
const getTrending = asyncHandler(async (req, res) => {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const posts = await Post.find({ createdAt: { $gte: sevenDaysAgo } })
    .sort({ 'stats.likeCount': -1 })
    .limit(20)
    .populate('author', 'username displayName avatar');

  // Like status for current user
  const postIds = posts.map((p) => p._id);
  const likes = await Like.find({
    user: req.user._id,
    post: { $in: postIds },
  }).select('post');

  const likedPostIds = new Set(likes.map((l) => l.post.toString()));

  const data = posts.map((p) => ({
    ...p.toJSON(),
    isLiked: likedPostIds.has(p._id.toString()),
  }));

  res.status(200).json({
    status: 'success',
    data,
  });
});

/* ========================================================================
   User's posts
   ======================================================================== */

/**
 * GET /api/posts/user/:userId
 */
const getUserPosts = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { cursor, limit = 20 } = req.query;
  const limitNum = Math.min(parseInt(limit, 10) || 20, 50);

  const query = { author: userId };
  if (cursor) {
    query._id = { $lt: cursor };
  }

  const posts = await Post.find(query)
    .sort({ _id: -1 })
    .limit(limitNum + 1)
    .populate('author', 'username displayName avatar');

  const hasMore = posts.length > limitNum;
  if (hasMore) posts.pop();

  // Like status
  const postIds = posts.map((p) => p._id);
  const likes = await Like.find({
    user: req.user._id,
    post: { $in: postIds },
  }).select('post');

  const likedPostIds = new Set(likes.map((l) => l.post.toString()));

  const data = posts.map((p) => ({
    ...p.toJSON(),
    isLiked: likedPostIds.has(p._id.toString()),
  }));

  res.status(200).json({
    status: 'success',
    data,
    hasMore,
  });
});

/* ========================================================================
   Single post
   ======================================================================== */

/**
 * GET /api/posts/:id
 */
const getPost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id).populate(
    'author',
    'username displayName avatar'
  );

  if (!post) {
    throw new AppError('Post not found.', 404);
  }

  // Like status
  const like = await Like.findOne({ user: req.user._id, post: post._id });

  res.status(200).json({
    status: 'success',
    data: {
      ...post.toJSON(),
      isLiked: !!like,
    },
  });
});

/* ========================================================================
   Update
   ======================================================================== */

/**
 * PUT /api/posts/:id
 */
const updatePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    throw new AppError('Post not found.', 404);
  }

  // Verify ownership
  if (post.author.toString() !== req.user._id.toString()) {
    throw new AppError('You are not authorised to update this post.', 403);
  }

  post.caption = req.body.caption !== undefined ? req.body.caption : post.caption;
  await post.save();

  await post.populate('author', 'username displayName avatar');

  res.status(200).json({
    status: 'success',
    data: { post },
  });
});

/* ========================================================================
   Delete
   ======================================================================== */

/**
 * DELETE /api/posts/:id
 */
const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    throw new AppError('Post not found.', 404);
  }

  // Verify ownership
  if (post.author.toString() !== req.user._id.toString()) {
    throw new AppError('You are not authorised to delete this post.', 403);
  }

  // Delete all related comments and likes
  await Promise.all([
    Comment.deleteMany({ post: post._id }),
    Like.deleteMany({ post: post._id }),
    Post.findByIdAndDelete(post._id),
  ]);

  // Decrement user postsCount
  await User.findByIdAndUpdate(req.user._id, {
    $inc: { 'stats.postsCount': -1 },
  });

  res.status(200).json({
    status: 'success',
    message: 'Post deleted successfully.',
  });
});

module.exports = {
  createPost,
  getFeed,
  getTrending,
  getUserPosts,
  getPost,
  updatePost,
  deletePost,
};

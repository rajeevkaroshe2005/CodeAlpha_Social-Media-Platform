const User = require('../models/User');
const Follow = require('../models/Follow');
const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getIO } = require('../utils/socketManager');

/* ========================================================================
   Profile
   ======================================================================== */

/**
 * GET /api/users/:username
 */
const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findOne({ username: req.params.username });

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  // Check follow status for the currently authenticated user
  let isFollowing = false;
  let isFollowedBy = false;

  if (req.user) {
    const [followDoc, followedByDoc] = await Promise.all([
      Follow.findOne({ follower: req.user._id, following: user._id }),
      Follow.findOne({ follower: user._id, following: req.user._id }),
    ]);
    isFollowing = !!followDoc;
    isFollowedBy = !!followedByDoc;
  }

  res.status(200).json({
    status: 'success',
    data: {
      user,
      isFollowing,
      isFollowedBy,
      isOwnProfile: req.user._id.toString() === user._id.toString(),
    },
  });
});

/**
 * PUT /api/users/profile
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { displayName, bio } = req.body;

  const updates = {};
  if (displayName !== undefined) updates.displayName = displayName;
  if (bio !== undefined) updates.bio = bio;

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    status: 'success',
    data: { user },
  });
});

/* ========================================================================
   Avatar & Cover uploads
   ======================================================================== */

/**
 * PUT /api/users/avatar
 */
const uploadAvatarController = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please upload an image file.', 400);
  }

  const avatarUrl = `/uploads/${req.file.filename}`;

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { avatar: avatarUrl },
    { new: true }
  );

  res.status(200).json({
    status: 'success',
    data: { avatar: user.avatar, user },
  });
});

/**
 * PUT /api/users/cover
 */
const uploadCoverController = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please upload an image file.', 400);
  }

  const coverUrl = `/uploads/${req.file.filename}`;

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { coverImage: coverUrl },
    { new: true }
  );

  res.status(200).json({
    status: 'success',
    data: { coverImage: user.coverImage, user },
  });
});

/* ========================================================================
   Follow / Unfollow
   ======================================================================== */

/**
 * POST /api/users/:id/follow
 */
const followUser = asyncHandler(async (req, res) => {
  const targetId = req.params.id;

  // Prevent self-follow
  if (req.user._id.toString() === targetId) {
    throw new AppError('You cannot follow yourself.', 400);
  }

  // Check target exists
  const targetUser = await User.findById(targetId);
  if (!targetUser) {
    throw new AppError('User not found.', 404);
  }

  // Check not already following
  const existingFollow = await Follow.findOne({
    follower: req.user._id,
    following: targetId,
  });
  if (existingFollow) {
    throw new AppError('You are already following this user.', 400);
  }

  // Create follow relationship
  await Follow.create({ follower: req.user._id, following: targetId });

  // Increment stats for both users
  await Promise.all([
    User.findByIdAndUpdate(req.user._id, {
      $inc: { 'stats.followingCount': 1 },
    }),
    User.findByIdAndUpdate(targetId, {
      $inc: { 'stats.followersCount': 1 },
    }),
  ]);

  // Create notification
  const notification = await Notification.create({
    recipient: targetId,
    type: 'follow',
    data: {
      actorId: req.user._id,
      actorUsername: req.user.username,
      actorAvatar: req.user.avatar,
    },
  });

  // Emit socket event
  try {
    getIO().to(targetId).emit('notification', notification);
  } catch (_) {
    /* Socket not initialised during tests — silently ignore */
  }

  res.status(200).json({
    status: 'success',
    message: `You are now following ${targetUser.username}.`,
  });
});

/**
 * DELETE /api/users/:id/follow
 */
const unfollowUser = asyncHandler(async (req, res) => {
  const targetId = req.params.id;

  const deleted = await Follow.findOneAndDelete({
    follower: req.user._id,
    following: targetId,
  });

  if (!deleted) {
    throw new AppError('You are not following this user.', 400);
  }

  // Decrement stats
  await Promise.all([
    User.findByIdAndUpdate(req.user._id, {
      $inc: { 'stats.followingCount': -1 },
    }),
    User.findByIdAndUpdate(targetId, {
      $inc: { 'stats.followersCount': -1 },
    }),
  ]);

  res.status(200).json({
    status: 'success',
    message: 'Unfollowed successfully.',
  });
});

/* ========================================================================
   Followers / Following lists
   ======================================================================== */

/**
 * GET /api/users/:id/followers
 */
const getFollowers = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { cursor, limit = 20 } = req.query;
  const limitNum = Math.min(parseInt(limit, 10) || 20, 50);

  const query = { following: id };
  if (cursor) {
    query._id = { $lt: cursor };
  }

  const follows = await Follow.find(query)
    .sort({ _id: -1 })
    .limit(limitNum + 1)
    .populate('follower', 'username displayName avatar stats');

  const hasMore = follows.length > limitNum;
  if (hasMore) follows.pop();

  const data = follows.map((f) => f.follower);

  res.status(200).json({
    status: 'success',
    data,
    hasMore,
  });
});

/**
 * GET /api/users/:id/following
 */
const getFollowing = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { cursor, limit = 20 } = req.query;
  const limitNum = Math.min(parseInt(limit, 10) || 20, 50);

  const query = { follower: id };
  if (cursor) {
    query._id = { $lt: cursor };
  }

  const follows = await Follow.find(query)
    .sort({ _id: -1 })
    .limit(limitNum + 1)
    .populate('following', 'username displayName avatar stats');

  const hasMore = follows.length > limitNum;
  if (hasMore) follows.pop();

  const data = follows.map((f) => f.following);

  res.status(200).json({
    status: 'success',
    data,
    hasMore,
  });
});

/* ========================================================================
   Discover
   ======================================================================== */

/**
 * GET /api/users/suggested
 */
const getSuggestedUsers = asyncHandler(async (req, res) => {
  // Get IDs of users the current user already follows
  const following = await Follow.find({ follower: req.user._id }).select(
    'following'
  );
  const followingIds = following.map((f) => f.following);

  // Exclude self + already-following
  const excludeIds = [req.user._id, ...followingIds];

  const users = await User.find({ _id: { $nin: excludeIds } })
    .sort({ 'stats.followersCount': -1 })
    .limit(5)
    .select('username displayName avatar bio stats');

  res.status(200).json({
    status: 'success',
    data: users,
  });
});

/**
 * GET /api/users/search?q=term
 */
const searchUsers = asyncHandler(async (req, res) => {
  const { q, limit = 10 } = req.query;

  if (!q || q.trim().length === 0) {
    return res.status(200).json({ status: 'success', data: [] });
  }

  const limitNum = Math.min(parseInt(limit, 10) || 10, 50);

  // Use text index for search
  const users = await User.find(
    { $text: { $search: q } },
    { score: { $meta: 'textScore' } }
  )
    .sort({ score: { $meta: 'textScore' } })
    .limit(limitNum)
    .select('username displayName avatar bio stats');

  res.status(200).json({
    status: 'success',
    data: users,
  });
});

module.exports = {
  getProfile,
  updateProfile,
  uploadAvatar: uploadAvatarController,
  uploadCover: uploadCoverController,
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  getSuggestedUsers,
  searchUsers,
};

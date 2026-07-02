const express = require('express');
const { protect } = require('../middleware/auth');
const { updateProfileRules, validate } = require('../middleware/validate');
const {
  uploadAvatar: uploadAvatarMiddleware,
  uploadCover: uploadCoverMiddleware,
} = require('../middleware/upload');
const {
  getProfile,
  updateProfile,
  uploadAvatar,
  uploadCover,
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  getSuggestedUsers,
  searchUsers,
} = require('../controllers/userController');

const router = express.Router();

// --- Discovery routes (must come before /:username to avoid param collision) ---
router.get('/suggested', protect, getSuggestedUsers);
router.get('/search', protect, searchUsers);

// --- Profile routes ---
router.get('/:username', protect, getProfile);
router.put('/profile', protect, updateProfileRules, validate, updateProfile);
router.put('/avatar', protect, uploadAvatarMiddleware, uploadAvatar);
router.put('/cover', protect, uploadCoverMiddleware, uploadCover);

// --- Follow routes ---
router.post('/:id/follow', protect, followUser);
router.delete('/:id/follow', protect, unfollowUser);
router.get('/:id/followers', protect, getFollowers);
router.get('/:id/following', protect, getFollowing);

module.exports = router;

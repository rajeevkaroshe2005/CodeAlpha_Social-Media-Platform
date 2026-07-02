const express = require('express');
const { protect } = require('../middleware/auth');
const {
  likePost,
  unlikePost,
  getLikeStatus,
} = require('../controllers/likeController');

const router = express.Router();

router.post('/:postId', protect, likePost);
router.delete('/:postId', protect, unlikePost);
router.get('/:postId', protect, getLikeStatus);

module.exports = router;

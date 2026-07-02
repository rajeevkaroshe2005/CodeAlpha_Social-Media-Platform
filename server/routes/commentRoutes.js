const express = require('express');
const { protect } = require('../middleware/auth');
const { createCommentRules, validate } = require('../middleware/validate');
const {
  addComment,
  getComments,
  deleteComment,
} = require('../controllers/commentController');

const router = express.Router();

router.post('/:postId', protect, createCommentRules, validate, addComment);
router.get('/:postId', protect, getComments);
router.delete('/:commentId', protect, deleteComment);

module.exports = router;

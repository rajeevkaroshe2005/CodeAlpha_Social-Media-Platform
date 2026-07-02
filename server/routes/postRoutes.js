const express = require('express');
const { protect } = require('../middleware/auth');
const { uploadPost } = require('../middleware/upload');
const { createPostRules, validate } = require('../middleware/validate');
const {
  createPost,
  getFeed,
  getTrending,
  getUserPosts,
  getPost,
  updatePost,
  deletePost,
} = require('../controllers/postController');

const router = express.Router();

// --- Feed & Trending (must come before /:id) ---
router.get('/feed', protect, getFeed);
router.get('/trending', protect, getTrending);
router.get('/user/:userId', protect, getUserPosts);

// --- CRUD ---
router.post('/', protect, uploadPost, createPostRules, validate, createPost);
router.get('/:id', protect, getPost);
router.put('/:id', protect, createPostRules, validate, updatePost);
router.delete('/:id', protect, deletePost);

module.exports = router;

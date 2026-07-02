const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/* ========================================================================
   Token helpers
   ======================================================================== */

const generateAccessToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m',
  });

const generateRefreshToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d',
  });

/** Cookie options for the refresh token */
const refreshCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/api/auth',
});

/* ========================================================================
   Controllers
   ======================================================================== */

/**
 * POST /api/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const { displayName, username, email, password } = req.body;

  // Check if username or email already in use
  const existingUser = await User.findOne({
    $or: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }],
  });

  if (existingUser) {
    const field =
      existingUser.email === email.toLowerCase() ? 'email' : 'username';
    throw new AppError(`This ${field} is already registered.`, 409);
  }

  // Create user
  const user = await User.create({ displayName, username, email, password });

  // Generate tokens
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Store refresh token
  await User.findByIdAndUpdate(user._id, {
    $push: { refreshTokens: refreshToken },
  });

  // Set refresh cookie
  res.cookie('refreshToken', refreshToken, refreshCookieOptions());

  // Remove password from output (select: false won't apply on .create())
  const userObj = user.toJSON();

  res.status(201).json({
    success: true,
    status: 'success',
    data: { user: userObj, accessToken },
  });
});

/**
 * POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Find user WITH password field
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    '+password'
  );

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  // Generate tokens
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Store refresh token
  await User.findByIdAndUpdate(user._id, {
    $push: { refreshTokens: refreshToken },
  });

  // Set refresh cookie
  res.cookie('refreshToken', refreshToken, refreshCookieOptions());

  const userObj = user.toJSON();

  res.status(200).json({
    success: true,
    status: 'success',
    data: { user: userObj, accessToken },
  });
});

/**
 * POST /api/auth/logout
 */
const logout = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken;

  if (token) {
    // Remove this specific refresh token from the user's array
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { refreshTokens: token },
    });
  }

  res.clearCookie('refreshToken', { path: '/api/auth' });

  res.status(200).json({
    success: true,
    status: 'success',
    message: 'Logged out successfully.',
  });
});

/**
 * POST /api/auth/refresh
 * Implements refresh-token rotation with reuse detection.
 */
const refreshTokenHandler = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken;

  if (!token) {
    throw new AppError('No refresh token provided.', 401);
  }

  // Verify the refresh token
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch (err) {
    // Clear potentially compromised cookie
    res.clearCookie('refreshToken', { path: '/api/auth' });
    throw new AppError('Invalid or expired refresh token.', 401);
  }

  // Find user and include refreshTokens
  const user = await User.findById(decoded.userId).select('+refreshTokens');

  if (!user) {
    throw new AppError('User not found.', 401);
  }

  // Reuse detection: if the token is NOT in the user's stored list,
  // someone may be replaying a stolen token → revoke ALL tokens.
  if (!user.refreshTokens.includes(token)) {
    user.refreshTokens = [];
    await user.save({ validateBeforeSave: false });
    res.clearCookie('refreshToken', { path: '/api/auth' });
    throw new AppError(
      'Refresh token reuse detected. All sessions have been revoked.',
      401
    );
  }

  // Rotate: remove old token, generate new pair
  const newAccessToken = generateAccessToken(user._id);
  const newRefreshToken = generateRefreshToken(user._id);

  user.refreshTokens = user.refreshTokens.filter((t) => t !== token);
  user.refreshTokens.push(newRefreshToken);
  await user.save({ validateBeforeSave: false });

  res.cookie('refreshToken', newRefreshToken, refreshCookieOptions());

  res.status(200).json({
    success: true,
    status: 'success',
    data: { accessToken: newAccessToken },
  });
});

/**
 * GET /api/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    status: 'success',
    data: { user: req.user },
  });
});

module.exports = {
  register,
  login,
  logout,
  refreshToken: refreshTokenHandler,
  getMe,
};

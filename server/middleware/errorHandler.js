const AppError = require('../utils/AppError');

/* ---------- Error-specific handlers ---------- */

/** Mongoose bad ObjectId */
const handleCastError = (err) =>
  new AppError(`Invalid ${err.path}: ${err.value}`, 400);

/** Mongoose schema validation errors */
const handleValidationError = (err) => {
  const messages = Object.values(err.errors).map((e) => e.message);
  return new AppError(`Validation failed: ${messages.join('. ')}`, 400);
};

/** MongoDB duplicate key (code 11000) */
const handleDuplicateKey = (err) => {
  const field = Object.keys(err.keyValue)[0];
  return new AppError(
    `Duplicate value for "${field}". This ${field} is already taken.`,
    409
  );
};

/** Multer file-upload errors */
const handleMulterError = (err) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return new AppError('File size exceeds the 5 MB limit.', 400);
  }
  return new AppError(err.message, 400);
};

/** JSON Web Token errors */
const handleJWTError = () =>
  new AppError('Invalid token. Please log in again.', 401);

const handleJWTExpiredError = () =>
  new AppError('Your session has expired. Please log in again.', 401);

/* ========================================================================
   Global Error Handler
   ======================================================================== */

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
  // Clone error properties so we don't mutate the original
  let error = { ...err, message: err.message, name: err.name };

  // Development logging
  if (process.env.NODE_ENV !== 'production') {
    console.error('❌ ERROR:', err);
  }

  // Map known error types to operational AppErrors
  if (error.name === 'CastError') error = handleCastError(error);
  if (error.name === 'ValidationError') error = handleValidationError(error);
  if (error.code === 11000) error = handleDuplicateKey(error);
  if (error.name === 'MulterError') error = handleMulterError(error);
  if (error.name === 'JsonWebTokenError') error = handleJWTError();
  if (error.name === 'TokenExpiredError') error = handleJWTExpiredError();

  // Determine status code & status
  const statusCode = error.statusCode || 500;
  const status = error.status || 'error';

  // Build response
  const response = {
    success: false,
    status,
    message: error.isOperational ? error.message : 'Something went wrong',
  };

  // Include stack trace in development for unhandled errors
  if (process.env.NODE_ENV !== 'production' && !error.isOperational) {
    response.message = error.message;
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = errorHandler;

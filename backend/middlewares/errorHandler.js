// ============================================================
//  GLOBAL ERROR HANDLER
//  Catches all errors thrown in route handlers and patches
// ============================================================

function errorHandler(err, req, res, next) {
  // Log the error
  console.error(`[${new Date().toISOString()}] ${err.stack || err.message}`);

  // Default status
  let status = err.status || err.statusCode || 500;

  // Clamp to valid HTTP range
  if (!Number.isInteger(status) || status < 100 || status > 599) status = 500;

  // In production, never leak stack traces or 
  const isProd = process.env.NODE_ENV === 'production';

  const response = {
    error: err.message || 'Internal server error',
  };

  // Only include details in development
  if (!isProd && err.details) {
    response.details = err.details;
  }

  // Only include stack trace in development
  if (!isProd && err.stack) {
    response.stack = err.stack.split('\n').slice(0, 5);
  }

  // SQLite constraint violations
  if (err.code === 'SQLITE_CONSTRAINT') {
    status = 409;
    response.error = 'Data conflict — this record already exists or violates a constraint.';
  }

  // SQLite busy/locked
  if (err.code === 'SQLITE_BUSY') {
    status = 503;
    response.error = 'Database is temporarily busy. Please retry.';
  }

  // JWT errors
  if (err.name === 'TokenExpiredError') {
    status = 401;
    response.error = 'Session expired. Please log in again.';
  }
  if (err.name === 'JsonWebTokenError') {
    status = 401;
    response.error = 'Invalid authentication token.';
  }
  if (err.name === 'TokenRevokedError') {
    status = 401;
    response.error = 'This session has been revoked. Please log in again.';
  }

  // Multer upload errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    status = 413;
    response.error = 'File too large. Maximum size is 10MB.';
  }
  if (err.message && err.message.startsWith('Invalid file type')) {
    status = 415;
    response.error = err.message;
  }

  // If headers already sent, delegate to Express default handler
  if (res.headersSent) {
    return next(err);
  }

  res.status(status).json(response);
}

module.exports = { errorHandler };

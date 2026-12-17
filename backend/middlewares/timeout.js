// ============================================================
//  REQUEST TIMEOUT MIDDLEWARE
//  Prevents long-running requests from holding resources
// ============================================================

function timeout(ms = 30000, message = 'Request timed out') {
  return (req, res, next) => {
    // Skip timeout for streaming endpoints (uploads/downloads)
    if (req.headers['content-type']?.includes('multipart/form-data')) return next();

    const timer = setTimeout(() => {
      if (!res.headersSent) {
        res.status(503).json({ error: message });
      }
    }, ms);

    res.on('finish', () => clearTimeout(timer));
    res.on('close', () => clearTimeout(timer));

    next();
  };
}

module.exports = { timeout };

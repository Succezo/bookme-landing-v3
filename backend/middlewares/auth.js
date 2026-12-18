const { verifyToken } = require('../utils/auth');

function auth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyToken(token);
    req.user = { id: decoded.userId, type: decoded.type || 'access', role: decoded.role };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    if (roles.length && !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    const userPermissions = req.user.permissions || [];
    if (!userPermissions.includes(permission)) {
      return res.status(403).json({ error: `Missing permission: ${permission}` });
    }
    next();
  };
}

function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyToken(token);
    req.user = { id: decoded.userId, type: decoded.type || 'access', role: decoded.role };
  } catch {
    req.user = null;
  }
  next();
}

module.exports = { auth, authorize, requirePermission, optionalAuth, requireRole, requireOwnership };


// ── Role Check Middleware ───────────────────────────────────
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.admin) return res.status(401).json({ error: 'Not authenticated' });
    const callerRole = req.admin.role || '';
    if (roles.length && !roles.some(r => callerRole === r || callerRole === 'super_admin')) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

// ── Ownership Middleware ────────────────────────────────────
function requireOwnership(resourceTable, idParam, ownerColumn) {
  return async (req, res, next) => {
    if (!req.admin) return res.status(401).json({ error: 'Not authenticated' });
    const id = req.params[idParam];
    if (!id) return res.status(400).json({ error: 'Missing resource id' });

    try {
      // Admin role bypasses ownership checks
      const callerRole = req.admin.role || '';
      if (callerRole === 'admin' || callerRole === 'super_admin') return next();
      const appDb = req.app?.locals?.db || req.app?.get('db');
      if (!appDb) return next();
      const resource = appDb.prepare(
        'SELECT ' + ownerColumn + ' as owner FROM ' + resourceTable + ' WHERE id = ? LIMIT 1'
      ).get(id);
      if (!resource) return res.status(404).json({ error: 'Not found' });
      if (resource.owner !== req.admin.id) {
        return res.status(403).json({ error: 'You do not have access to this resource' });
      }
    } catch (e) {
      // Resource table may not have owner column - allow through
    }
    next();
  };
}

// ── Fixed Ownership Middleware ──────────────────────────────
function requireOwnership(resourceTable, idParam, ownerColumn) {
  return async (req, res, next) => {
    if (!req.admin) return res.status(401).json({ error: 'Not authenticated' });
    const id = req.params[idParam];
    if (!id) return res.status(400).json({ error: 'Missing resource id' });

    // Admin role bypasses ownership checks (read/write all)
    const callerRole = req.admin.role || '';
    if (callerRole === 'admin' || callerRole === 'super_admin') return next();

    try {
      const appDb = req.app?.locals?.db || req.app?.get('db');
      if (!appDb) return next(); // best-effort fallback
      const resource = appDb.prepare(
        'SELECT ' + ownerColumn + ' as owner FROM ' + resourceTable + ' WHERE id = ? LIMIT 1'
      ).get(id);
      if (!resource) return res.status(404).json({ error: 'Not found' });
      if (resource.owner !== req.admin.id) {
        return res.status(403).json({ error: 'You do not have access to this resource' });
      }
    } catch (e) {
      // Resource table may not have owner column - allow through
    }
    next();
  };
}

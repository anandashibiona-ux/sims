/**
 * Role authorization middleware factory allowing only specified roles on a route.
 * Runs after authMiddleware and enforces RBAC across routes/*.js.
 */
function allowRoles(...roles) {
  const allowed = roles.map((r) => String(r).toLowerCase());

  return function roleGuard(req, res, next) {
    if (!req.user) {
      const err = new Error('Authentication required.');
      err.statusCode = 401;
      return next(err);
    }

    const userRole = String(req.user.role || '').toLowerCase();
    if (!allowed.includes(userRole)) {
      const err = new Error('Access denied: insufficient permissions.');
      err.statusCode = 403;
      return next(err);
    }

    return next();
  };
}

module.exports = { allowRoles };

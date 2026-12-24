/**
 * Restrict route access to specific user roles (admin, faculty, student).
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

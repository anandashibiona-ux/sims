/**
 * Async route wrapper that forwards any rejected promise to Express errorHandler.
 * Used by all controller handlers to avoid repetitive try/catch blocks.
 */
function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;

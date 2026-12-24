/**
 * Return a consistent 404 JSON response for unmatched API/server routes.
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: 'Requested endpoint was not found.',
  });
}

module.exports = notFoundHandler;

/**
 * Express fallback middleware returning a consistent 404 JSON payload
 * for unmatched API or static routes. Wired at the end of server.js.
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: 'Requested endpoint was not found.',
  });
}

module.exports = notFoundHandler;

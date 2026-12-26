/**
 * Application entry point for the SIMS Express backend.
 * Configures security headers, static hosting, database connection check,
 * API route mounts, and central 404/error handlers; exports app for serverless.
 */
require('dotenv').config();
const path = require('path');
const express = require('express');
const compression = require('compression');
const helmet = require('helmet');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const studentRoutes = require('./routes/studentRoutes');
const adminRoutes = require('./routes/adminRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const showcaseRoutes = require('./routes/showcaseRoutes');
const campusRoutes = require('./routes/campusRoutes');
const notFoundHandler = require('./middleware/notFoundHandler');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Trust first proxy when running behind Vercel or explicitly enabled via TRUST_PROXY=1
if (process.env.TRUST_PROXY === '1' || process.env.VERCEL === '1') {
  app.set('trust proxy', 1);
}

// Security headers with strict CSP (no inline scripts/styles/handlers; allow blob/data for photo previews)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        scriptSrcAttr: ["'none'"],
        styleSrc: ["'self'"],
        fontSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
      },
    },
  })
);

// Compress text/JSON/CSS/JS/HTML responses (>= 1 KB) over HTTP
app.use(compression());

// Parse JSON bodies with strict size limit
app.use(express.json({ limit: '10kb' }));

// Serve static frontend files locally with explicit cache lifetimes (Vercel serves public/ via Edge CDN)
app.use(
  express.static(path.join(__dirname, 'public'), {
    maxAge: '1d',
    etag: true,
    setHeaders: (res, filePath) => {
      if (/\.html?$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'no-cache');
      } else if (/\.(woff2?|ttf|otf|eot)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else if (/\.(css|js|svg|png|jpe?g|webp|json|ico)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    },
  })
);

// Public health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SIMS server is running',
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
    },
  });
});

/**
 * Validate required environment variables before serving API traffic or booting locally.
 */
function validateEnv({ exitOnFailure = true } = {}) {
  const fail = (message) => {
    if (exitOnFailure) {
      console.error(message);
      process.exit(1);
    }
    const err = new Error(message);
    err.statusCode = 500;
    throw err;
  };

  if (!process.env.MONGO_URI || !process.env.MONGO_URI.trim()) {
    fail('SIMS startup error: MONGO_URI environment variable is missing.');
  }

  if (!process.env.JWT_SECRET || !process.env.JWT_SECRET.trim()) {
    fail('SIMS startup error: JWT_SECRET environment variable is missing.');
  }

  if (process.env.JWT_SECRET.trim().length < 32) {
    fail('SIMS startup error: JWT_SECRET must be at least 32 characters long.');
  }
}

/**
 * Ensure MongoDB is connected before handling API requests (reuses cached connection in serverless).
 */
async function ensureDatabase(req, res, next) {
  if (req.baseUrl === '/api/auth' && req.path === '/logout' && req.method === 'POST') {
    return next();
  }
  try {
    validateEnv({ exitOnFailure: false });
    await connectDB();
    return next();
  } catch (err) {
    return next(err);
  }
}

// API Routes
app.use('/api/auth', ensureDatabase, authRoutes);
app.use('/api/students', ensureDatabase, studentRoutes);
app.use('/api/admin', ensureDatabase, adminRoutes);
app.use('/api/announcements', ensureDatabase, announcementRoutes);
app.use('/api/showcase', ensureDatabase, showcaseRoutes);
app.use('/api/campus', ensureDatabase, campusRoutes);

// Avoid spurious browser 404 console noise for automatic favicon probes
app.get('/favicon.ico', (req, res) => res.status(204).end());

// 404 and central error handlers
app.use('/api', notFoundHandler);
app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  validateEnv();

  try {
    await connectDB();
  } catch (err) {
    console.error('SIMS server did not start because database connection failed.');
    process.exit(1);
  }

  const port = Number.parseInt(process.env.PORT, 10) || 5000;
  app.listen(port, () => {
    console.log(`SIMS server listening on port ${port}`);
  });
}

if (require.main === module) {
  startServer();
}

// Export Express app directly for Vercel serverless detection while keeping helper properties
app.app = app;
app.validateEnv = validateEnv;
app.startServer = startServer;

module.exports = app;

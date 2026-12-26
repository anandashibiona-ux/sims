/**
 * Manages the shared MongoDB Atlas connection via Mongoose.
 * Imported by server.js and standalone CLI scripts in scripts/.
 */
const mongoose = require('mongoose');

let cached = global.__simsDbCache;
if (!cached) {
  cached = global.__simsDbCache = { conn: null, promise: null };
}

function connectDB() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri || !mongoUri.trim()) {
    return Promise.reject(new Error('MONGO_URI is missing in environment configuration.'));
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return Promise.resolve(cached.conn);
  }

  if (mongoose.connection.readyState !== 1 && mongoose.connection.readyState !== 2) {
    cached.conn = null;
    cached.promise = null;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(mongoUri.trim(), {
        dbName: 'campusconnect',
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
      })
      .then((conn) => {
        cached.conn = conn;
        console.log(
          `SIMS MongoDB connected: host=${conn.connection.host}, db=${conn.connection.name}`
        );
        return conn;
      })
      .catch((err) => {
        cached.conn = null;
        cached.promise = null;
        console.error(`SIMS MongoDB connection failed: ${err.message}`);

        if (err.message && err.message.includes('querySrv')) {
          console.error(
            'Diagnosis: DNS SRV lookup failed. Check DNS settings (e.g., 8.8.8.8 / 1.1.1.1) or use the non-SRV standard connection string from Atlas.'
          );
        } else if (err.message && /auth/i.test(err.message)) {
          console.error(
            'Diagnosis: Authentication failed. Verify Atlas username/password and URL-encode special characters in the password.'
          );
        } else if (err.name === 'MongooseServerSelectionError') {
          console.error(
            'Diagnosis: Could not reach Atlas cluster. Verify your current IP (or 0.0.0.0/0 for cloud hosting) is added to Atlas Network Access allowlist.'
          );
        }

        throw err;
      });
  }

  return cached.promise;
}

module.exports = connectDB;

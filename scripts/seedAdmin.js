/**
 * CLI script to seed the initial Administrator account safely from .env.
 * Never elevates existing non-admin users; talks to config/db.js and models/User.js.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const { EMAIL_REGEX } = require('../utils/helpers');

async function seedAdmin() {
  const adminName = (process.env.ADMIN_NAME || '').trim();
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';

  if (!process.env.MONGO_URI || !process.env.MONGO_URI.trim()) {
    console.error('[SIMS seed:admin] Seed error: MONGO_URI is missing in .env.');
    process.exit(1);
  }

  if (!adminName || adminName.length < 2 || adminName.length > 100) {
    console.error(
      '[SIMS seed:admin] Seed error: ADMIN_NAME must be between 2 and 100 characters.'
    );
    process.exit(1);
  }

  if (!adminEmail || adminEmail.length > 254 || !EMAIL_REGEX.test(adminEmail)) {
    console.error(
      '[SIMS seed:admin] Seed error: ADMIN_EMAIL must be a valid email address.'
    );
    process.exit(1);
  }

  if (
    adminPassword.length < 8 ||
    adminPassword.length > 72 ||
    !/[A-Za-z]/.test(adminPassword) ||
    !/\d/.test(adminPassword)
  ) {
    console.error(
      '[SIMS seed:admin] Seed error: ADMIN_PASSWORD must be 8–72 characters with at least one letter and one number.'
    );
    process.exit(1);
  }

  let connected = false;
  try {
    await connectDB();
    connected = true;

    const existingUser = await User.findOne({ email: adminEmail }).select('role email');

    if (existingUser) {
      if (existingUser.role === 'admin') {
        console.log(
          `[SIMS seed:admin] Admin account already exists for ${existingUser.email}. No changes made.`
        );
        return 0;
      }

      console.error(
        `[SIMS seed:admin] Seed refused: an existing ${existingUser.role} account already uses ${existingUser.email}. Ordinary accounts are never promoted to admin.`
      );
      return 1;
    }

    await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      isActive: true,
    });

    console.log(`[SIMS seed:admin] Admin account seeded successfully for ${adminEmail}.`);
    return 0;
  } catch (err) {
    console.error(`[SIMS seed:admin] Admin seed failed: ${err.message}`);
    return 1;
  } finally {
    if (connected) {
      await mongoose.connection.close();
      console.log('[SIMS seed:admin] Database connection closed.');
    }
  }
}

seedAdmin().then((exitCode) => {
  process.exit(exitCode);
});

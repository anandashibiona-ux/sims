/**
 * Explicit idempotent CLI script to create or link Mentor documents for existing faculty users.
 * Supports --dry-run to inspect counts without writing database changes.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Mentor = require('../models/Mentor');

const isDryRun = process.argv.includes('--dry-run');

async function backfillFacultyMentors() {
  let connected = false;
  try {
    await connectDB();
    connected = true;

    const facultyUsers = await User.find({ role: 'faculty' })
      .select('_id name email isActive')
      .lean();

    if (facultyUsers.length === 0) {
      console.log('[SIMS backfill:mentors] No faculty accounts found.');
      return;
    }

    const existingMentors = await Mentor.find({
      $or: [
        { user: { $in: facultyUsers.map((u) => u._id) } },
        { email: { $in: facultyUsers.map((u) => u.email) } },
      ],
    })
      .select('_id user email')
      .lean();

    const byUser = new Map();
    const byEmail = new Map();
    existingMentors.forEach((m) => {
      if (m.user) byUser.set(String(m.user), m);
      if (m.email) byEmail.set(String(m.email).toLowerCase(), m);
    });

    const bulkOps = [];
    const toInsert = [];

    for (const fac of facultyUsers) {
      if (byUser.has(String(fac._id))) continue;
      const emailMatch = byEmail.get(String(fac.email).toLowerCase());
      if (emailMatch && !emailMatch.user) {
        bulkOps.push({
          updateOne: {
            filter: { _id: emailMatch._id, user: null },
            update: { $set: { user: fac._id, name: fac.name, isActive: Boolean(fac.isActive) } },
          },
        });
      } else if (!emailMatch) {
        toInsert.push({
          user: fac._id,
          name: fac.name,
          email: fac.email,
          department: 'Academic Faculty',
          designation: 'Faculty Mentor',
          officeRoom: 'Faculty Block',
          officeHours: 'Mon – Fri · 2:00 PM – 4:00 PM',
          specialization: 'Academic advising & student mentorship',
          isActive: Boolean(fac.isActive),
          createdBy: fac._id,
        });
      }
    }

    if (isDryRun) {
      console.log('[SIMS backfill:mentors --dry-run] No changes written.');
      console.log(`  Faculty accounts inspected: ${facultyUsers.length}`);
      console.log(`  Unlinked Mentor records to link by email: ${bulkOps.length}`);
      console.log(`  Missing Mentor records to create: ${toInsert.length}`);
      return;
    }

    if (bulkOps.length > 0) await Mentor.bulkWrite(bulkOps);
    if (toInsert.length > 0) await Mentor.insertMany(toInsert, { ordered: false });

    console.log(
      `[SIMS backfill:mentors] Linked ${bulkOps.length} existing mentor(s) and created ${toInsert.length} mentor profile(s).`
    );
  } finally {
    if (connected) {
      await mongoose.connection.close();
      console.log('[SIMS backfill:mentors] Database connection closed.');
    }
  }
}

backfillFacultyMentors()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[SIMS backfill:mentors] Backfill failed:', err.message);
    process.exit(1);
  });

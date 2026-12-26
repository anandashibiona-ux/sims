/**
 * One-time idempotent migration script moving legacy Student.coverImage values
 * to User.coverImage (single source of truth) and unsetting Student.coverImage.
 * Supports --dry-run to report affected document counts without writing changes.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const isDryRun = process.argv.includes('--dry-run');

async function migrateStudentCovers() {
  let connected = false;
  try {
    await connectDB();
    connected = true;

    const db = mongoose.connection.db;
    const studentsColl = db.collection('students');
    const usersColl = db.collection('users');

    const [legacyStudents, nullFieldCount] = await Promise.all([
      studentsColl
        .find(
          { coverImage: { $exists: true, $ne: null } },
          { projection: { _id: 1, user: 1, coverImage: 1 } }
        )
        .toArray(),
      studentsColl.countDocuments({ coverImage: null }),
    ]);

    const candidateUserIds = [
      ...new Set(legacyStudents.map((s) => s.user).filter(Boolean).map(String)),
    ].map((id) => new mongoose.Types.ObjectId(id));

    const eligibleUsers =
      candidateUserIds.length > 0
        ? await usersColl
            .find(
              {
                _id: { $in: candidateUserIds },
                $or: [{ coverImage: null }, { coverImage: { $exists: false } }],
              },
              { projection: { _id: 1 } }
            )
            .toArray()
        : [];
    const eligibleSet = new Set(eligibleUsers.map((u) => String(u._id)));

    const totalFieldsToUnset = legacyStudents.length + nullFieldCount;

    if (isDryRun) {
      console.log('[SIMS migrate:covers --dry-run] No changes written.');
      console.log(`  Legacy students with non-null coverImage: ${legacyStudents.length}`);
      console.log(`  Users whose User.coverImage would be updated: ${eligibleSet.size}`);
      console.log(`  Legacy students with null coverImage to unset: ${nullFieldCount}`);
      console.log(`  Total Student.coverImage fields that would be unset: ${totalFieldsToUnset}`);
      return;
    }

    let copied = 0;
    for (const stu of legacyStudents) {
      if (stu.user && stu.coverImage && eligibleSet.has(String(stu.user))) {
        const res = await usersColl.updateOne(
          { _id: stu.user, $or: [{ coverImage: null }, { coverImage: { $exists: false } }] },
          { $set: { coverImage: stu.coverImage } }
        );
        if (res.modifiedCount) {
          copied += res.modifiedCount;
          eligibleSet.delete(String(stu.user));
        }
      }
    }

    const unsetRes = await studentsColl.updateMany(
      { coverImage: { $exists: true } },
      { $unset: { coverImage: '' } }
    );

    console.log(
      `[SIMS migrate:covers] Copied ${copied} cover(s) to User.coverImage and unset ${unsetRes.modifiedCount || 0} Student.coverImage field(s).`
    );
  } finally {
    if (connected) {
      await mongoose.connection.close();
      console.log('[SIMS migrate:covers] Database connection closed.');
    }
  }
}

migrateStudentCovers()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[SIMS migrate:covers] Migration failed:', err.message);
    process.exit(1);
  });

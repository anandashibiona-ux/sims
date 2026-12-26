/**
 * Handles MongoDB binary uploads and downloads for Student, Faculty, and Admin
 * portrait photos (/api/students/profile/photo, /api/students/:id/photo,
 * /api/auth/profile/photo, /api/auth/users/:id/photo) with magic-byte validation and ETags.
 */
const mongoose = require('mongoose');
const User = require('../models/User');
const Student = require('../models/Student');
const StudentPhoto = require('../models/StudentPhoto');
const asyncHandler = require('../utils/asyncHandler');
const { hasValidImageMagicBytes } = require('../utils/helpers');

function sendBinaryImage(req, res, { data, contentType, updatedAt, prefix, id }) {
  const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data.buffer || data);
  const updatedMs = updatedAt ? new Date(updatedAt).getTime() : 0;
  const etag = `"${prefix}-${id}-${updatedMs}-${buffer.length}"`;

  res.set('Content-Type', contentType);
  res.set('Cache-Control', 'private, no-cache');
  res.set('ETag', etag);

  if (req.headers['if-none-match'] === etag) {
    return res.status(304).end();
  }

  res.set('Content-Length', String(buffer.length));
  return res.status(200).send(buffer);
}

/**
 * POST /api/students/profile/photo
 * Student uploads or replaces their profile photo (field name: 'photo'), stored in MongoDB.
 */
const uploadProfilePhoto = asyncHandler(async (req, res) => {
  if (!req.file || !Buffer.isBuffer(req.file.buffer)) {
    return res.status(400).json({
      success: false,
      message: 'Please select an image file to upload.',
    });
  }

  if (!hasValidImageMagicBytes(req.file.buffer, req.file.buffer.length, req.file.mimetype)) {
    return res.status(415).json({
      success: false,
      message: 'Invalid file content. File signature does not match JPEG, PNG, or WebP.',
    });
  }

  const student = await Student.findOne({ user: req.user._id }).select('_id hasPhoto').lean();
  if (!student) {
    return res.status(404).json({
      success: false,
      message: 'Student profile not found.',
    });
  }

  const now = new Date();
  await StudentPhoto.findOneAndUpdate(
    { student: student._id },
    {
      $set: {
        data: req.file.buffer,
        contentType: req.file.mimetype,
        size: req.file.size,
        updatedAt: now,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
  );

  await Promise.all([
    !student.hasPhoto
      ? Student.updateOne(
        { _id: student._id },
        { $set: { hasPhoto: true }, $unset: { photoPath: 1 } }
      )
      : Promise.resolve(),
    User.updateOne(
      { _id: req.user._id },
      { $set: { hasPhoto: true, photoUpdatedAt: now } }
    ),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Profile photo uploaded successfully',
    data: { hasPhoto: true },
  });
});

/**
 * GET /api/students/:id/photo
 * Serve student profile photo from MongoDB with role and ownership checks.
 */
const getStudentPhoto = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid student ID format.',
    });
  }

  const [student, photo] = await Promise.all([
    Student.findById(id).select('_id user').lean(),
    StudentPhoto.findOne({ student: id }).select('data contentType updatedAt').lean(),
  ]);

  if (!student || !student.user) {
    return res.status(404).json({
      success: false,
      message: 'Student not found.',
    });
  }

  if (req.user.role === 'student' && student.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: you may only access your own profile photo.',
    });
  }

  if (!photo || !photo.data) {
    return res.status(404).json({
      success: false,
      message: 'Profile photo not found.',
    });
  }

  return sendBinaryImage(req, res, {
    data: photo.data,
    contentType: photo.contentType,
    updatedAt: photo.updatedAt,
    prefix: 's',
    id: student._id,
  });
});

/**
 * POST /api/auth/profile/photo
 * Upload or replace the signed-in user's portrait photo (stored in MongoDB).
 */
const uploadMyPhoto = asyncHandler(async (req, res) => {
  if (!req.file || !Buffer.isBuffer(req.file.buffer)) {
    return res.status(400).json({
      success: false,
      message: 'Please attach a JPEG, PNG, or WebP image in the photo field.',
    });
  }

  if (!hasValidImageMagicBytes(req.file.buffer, req.file.buffer.length, req.file.mimetype)) {
    return res.status(415).json({
      success: false,
      message: 'Invalid file content. Uploaded file does not match a valid image signature.',
    });
  }

  const now = new Date();
  await User.updateOne(
    { _id: req.user._id },
    {
      $set: {
        hasPhoto: true,
        photoData: req.file.buffer,
        photoContentType: req.file.mimetype,
        photoUpdatedAt: now,
      },
    }
  );

  // Keep StudentPhoto in sync when a student uploads via /api/auth/profile/photo
  if (req.user.role === 'student') {
    const stu = await Student.findOne({ user: req.user._id }).select('_id hasPhoto').lean();
    if (stu) {
      await StudentPhoto.findOneAndUpdate(
        { student: stu._id },
        {
          $set: {
            data: req.file.buffer,
            contentType: req.file.mimetype,
            size: req.file.size,
            updatedAt: now,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      if (!stu.hasPhoto) {
        await Student.updateOne({ _id: stu._id }, { $set: { hasPhoto: true } });
      }
    }
  }

  return res.status(200).json({
    success: true,
    message: 'Profile photo updated successfully',
    data: { hasPhoto: true },
  });
});

async function serveUserPhoto(req, res, targetUserId) {
  if (!mongoose.isValidObjectId(targetUserId)) {
    return res.status(400).json({ success: false, message: 'Invalid user ID format.' });
  }

  const target = await User.findById(targetUserId)
    .select('_id role hasPhoto photoData photoContentType photoUpdatedAt')
    .lean();

  if (!target) {
    return res.status(404).json({ success: false, message: 'User account not found.' });
  }

  if (req.user.role === 'student' && target.role === 'student' && String(target._id) !== String(req.user._id)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: you may only access your own profile photo.',
    });
  }

  let data = target.photoData;
  let contentType = target.photoContentType;
  let updatedAt = target.photoUpdatedAt;

  if (!data && target.role === 'student') {
    const stu = await Student.findOne({ user: target._id }).select('_id').lean();
    if (stu) {
      const stuPhoto = await StudentPhoto.findOne({ student: stu._id }).select('data contentType updatedAt').lean();
      if (stuPhoto && stuPhoto.data) {
        data = stuPhoto.data;
        contentType = stuPhoto.contentType;
        updatedAt = stuPhoto.updatedAt;
      }
    }
  }

  if (!data || !contentType) {
    return res.status(404).json({ success: false, message: 'Profile photo not found.' });
  }

  return sendBinaryImage(req, res, {
    data,
    contentType,
    updatedAt,
    prefix: 'u',
    id: target._id,
  });
}

const getMyPhoto = asyncHandler((req, res) => serveUserPhoto(req, res, req.user._id));
const getUserPhoto = asyncHandler((req, res) => serveUserPhoto(req, res, req.params.id));

module.exports = {
  uploadProfilePhoto,
  getStudentPhoto,
  uploadMyPhoto,
  getMyPhoto,
  getUserPhoto,
};

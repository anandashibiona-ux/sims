const mongoose = require('mongoose');
const Student = require('../models/Student');
const StudentPhoto = require('../models/StudentPhoto');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Verify buffer magic bytes match the declared allowed MIME type (JPEG, PNG, or WebP).
 */
function hasValidImageMagicBytes(buffer, bytesRead, mimetype) {
  if (!buffer || bytesRead < 3) return false;

  if (mimetype === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimetype === 'image/png') {
    return (
      bytesRead >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimetype === 'image/webp') {
    return (
      bytesRead >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    );
  }
  return false;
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

  await StudentPhoto.findOneAndUpdate(
    { student: student._id },
    {
      $set: {
        data: req.file.buffer,
        contentType: req.file.mimetype,
        size: req.file.size,
        updatedAt: new Date(),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
  );

  if (!student.hasPhoto) {
    await Student.updateOne(
      { _id: student._id },
      { $set: { hasPhoto: true }, $unset: { photoPath: 1 } }
    );
  }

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

  const buffer = Buffer.isBuffer(photo.data)
    ? photo.data
    : Buffer.from(photo.data.buffer || photo.data);
  const updatedMs = photo.updatedAt ? new Date(photo.updatedAt).getTime() : 0;
  const etag = `"${student._id}-${updatedMs}-${buffer.length}"`;

  res.set('Content-Type', photo.contentType);
  res.set('Cache-Control', 'private, no-cache');
  res.set('ETag', etag);

  if (req.headers['if-none-match'] === etag) {
    return res.status(304).end();
  }

  res.set('Content-Length', String(buffer.length));
  return res.status(200).send(buffer);
});

module.exports = {
  uploadProfilePhoto,
  getStudentPhoto,
  hasValidImageMagicBytes,
};

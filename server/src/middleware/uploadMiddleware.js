const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const resumeStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = path.join(env.upload.dir, 'resumes');
    ensureDir(dir);
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `resume-${uuidv4()}${ext}`);
  },
});

const ALLOWED_RESUME_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const ALLOWED_RESUME_EXTS = new Set(['.pdf', '.docx']);

const uploadResume = multer({
  storage: resumeStorage,
  limits: { fileSize: env.upload.maxFileSizeMb * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_RESUME_MIMES.has(file.mimetype) || !ALLOWED_RESUME_EXTS.has(ext)) {
      return cb(new ApiError(400, 'Only PDF and DOCX resume files (max 5 MB) are allowed'));
    }
    cb(null, true);
  },
});

/**
 * Verifies file magic bytes after Multer writes to disk to prevent spoofed extensions.
 */
function verifyResumeMagicBytes(filePath, mimetype) {
  const fd = fs.openSync(filePath, 'r');
  const header = Buffer.alloc(4);
  fs.readSync(fd, header, 0, 4, 0);
  fs.closeSync(fd);

  if (mimetype === 'application/pdf') {
    const isPdf = header.toString('utf8', 0, 4) === '%PDF';
    if (!isPdf) {
      fs.unlinkSync(filePath);
      throw new ApiError(400, 'Invalid PDF file signature');
    }
  } else {
    // DOCX files are ZIP containers starting with PK\x03\x04
    const isZip = header[0] === 0x50 && header[1] === 0x4b;
    if (!isZip) {
      fs.unlinkSync(filePath);
      throw new ApiError(400, 'Invalid DOCX file signature');
    }
  }
}

const logoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = path.join(env.upload.dir, 'logos');
    ensureDir(dir);
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `logo-${uuidv4()}${ext}`);
  },
});

const uploadLogo = multer({
  storage: logoStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = new Set(['image/png', 'image/jpeg', 'image/webp']);
    if (!allowed.has(file.mimetype)) {
      return cb(new ApiError(400, 'Only PNG, JPEG, or WEBP logo images (max 2 MB) are allowed'));
    }
    cb(null, true);
  },
});

module.exports = { uploadResume, verifyResumeMagicBytes, uploadLogo };

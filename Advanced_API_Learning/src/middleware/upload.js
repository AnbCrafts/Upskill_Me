import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { AppError } from '../utils/AppError.js';

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB
const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
});

export const uploadSingle = upload.single('file');

function detectFileType(buffer) {
  if (!buffer || buffer.length < 4) return null;

  // PNG: 89 50 4E 47
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return { ext: 'png', mimeType: 'image/png' };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mimeType: 'image/jpeg' };
  }

  // PDF: %PDF- (25 50 44 46 2D)
  if (
    buffer.length >= 5 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return { ext: 'pdf', mimeType: 'application/pdf' };
  }

  return null;
}

export async function validateAndSaveAttachment(req, _res, next) {
  try {
    if (!req.file) {
      return next(new AppError('File is required under field "file"', 400, 'FILE_REQUIRED'));
    }

    const detected = detectFileType(req.file.buffer);
    if (!detected) {
      return next(
        new AppError(
          'Unsupported or spoofed file type. Allowed: PNG, JPEG, PDF',
          400,
          'INVALID_FILE_TYPE',
        ),
      );
    }

    await mkdir(UPLOAD_DIR, { recursive: true });

    const safeFilename = `${randomUUID()}.${detected.ext}`;
    const fullPath = path.join(UPLOAD_DIR, safeFilename);
    await writeFile(fullPath, req.file.buffer);

    req.uploadedAttachment = {
      filename: safeFilename,
      mimeType: detected.mimeType,
      size: req.file.size,
      uploadedAt: new Date(),
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

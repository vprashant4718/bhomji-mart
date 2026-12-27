import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { uploadImageToCloudinary } from '../services/cloudinaryService.js';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

/**
 * Validates raster image magic bytes so spoofed MIME headers or SVG/HTML payloads are rejected.
 */
const hasValidImageSignature = (buf: Buffer): boolean => {
  if (!buf || buf.length < 12) return false;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
  // GIF: 47 49 46 38
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return true;
  // WebP: RIFF....WEBP
  if (
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return true;
  }
  // AVIF: ....ftypavif / ....ftypavis
  if (buf.toString('ascii', 4, 8) === 'ftyp') {
    const brand = buf.toString('ascii', 8, 12);
    if (brand === 'avif' || brand === 'avis' || brand === 'mif1') return true;
  }

  return false;
};

// Configure multer memory storage
const storage = multer.memoryStorage();

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype.toLowerCase())) {
      cb(null, true);
    } else {
      cb(new Error('Only raster image files (JPEG, PNG, WebP, AVIF, GIF) are allowed'));
    }
  },
});

export const handleImageUpload = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({
        success: false,
        message: 'No image file provided in request. Field name must be "image".',
      });
      return;
    }

    if (!hasValidImageSignature(req.file.buffer)) {
      res.status(400).json({
        success: false,
        message: 'Invalid image file signature. File content does not match an allowed raster image.',
      });
      return;
    }

    const rawFolder = String((req.query.folder as string) || (req.body.folder as string) || 'catalog');
    const folder = rawFolder.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'catalog';

    const result = await uploadImageToCloudinary(req.file.buffer, req.file.mimetype, folder);

    res.status(200).json({
      success: true,
      message: result.isCloudinary
        ? 'Image uploaded successfully to Cloudinary'
        : 'Image processed successfully (Base64 fallback)',
      url: result.url,
      publicId: result.publicId,
      isCloudinary: result.isCloudinary,
    });
  } catch (error: any) {
    next(error);
  }
};

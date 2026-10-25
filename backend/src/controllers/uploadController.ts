import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { uploadImageToCloudinary } from '../services/cloudinaryService.js';

// Configure multer memory storage
const storage = multer.memoryStorage();

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPEG, PNG, WebP, AVIF, GIF) are allowed'));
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

    const folder = (req.query.folder as string) || (req.body.folder as string) || 'catalog';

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

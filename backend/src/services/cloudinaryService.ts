import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { ENV } from '../config/env.js';

// Configure Cloudinary SDK
if (ENV.CLOUDINARY_CLOUD_NAME && ENV.CLOUDINARY_API_KEY && ENV.CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: ENV.CLOUDINARY_CLOUD_NAME,
    api_key: ENV.CLOUDINARY_API_KEY,
    api_secret: ENV.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export interface UploadResult {
  url: string;
  publicId: string;
  format?: string;
  bytes?: number;
  isCloudinary: boolean;
}

/**
 * Upload an image buffer to Cloudinary with automatic fallback
 */
export const uploadImageToCloudinary = async (
  buffer: Buffer,
  mimetype: string,
  folder = 'bhomji_mart'
): Promise<UploadResult> => {
  // Check if Cloudinary is configured
  const isConfigured = Boolean(
    ENV.CLOUDINARY_CLOUD_NAME && ENV.CLOUDINARY_API_KEY && ENV.CLOUDINARY_API_SECRET
  );

  if (isConfigured) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `bhomji_mart/${folder}`,
          resource_type: 'image',
          transformation: [{ quality: 'auto', fetch_format: 'auto' }],
        },
        (error, result: UploadApiResponse | undefined) => {
          if (error || !result) {
            reject(error || new Error('Failed to upload image to Cloudinary'));
            return;
          }

          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            format: result.format,
            bytes: result.bytes,
            isCloudinary: true,
          });
        }
      );

      uploadStream.end(buffer);
    });
  }

  // Graceful fallback when Cloudinary credentials are not yet entered
  console.warn(
    '⚠️ Cloudinary credentials not detected in .env. Storing as optimized base64 data URI temporarily.'
  );
  const base64Data = buffer.toString('base64');
  const dataUri = `data:${mimetype};base64,${base64Data}`;

  return {
    url: dataUri,
    publicId: `local_${Date.now()}`,
    isCloudinary: false,
  };
};

import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import cloudinary from '../config/cloudinary.js';
import ApiError from '../utils/ApiError.js';
import StatusCodes from '../common/StatusCodes.js';

const createStorage = (folder) =>
  new CloudinaryStorage({
    cloudinary,
    params: {
      folder: `ecommerce/${folder}`,
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
      transformation: [{ quality: 'auto', fetch_format: 'auto' }],
    },
  });

const fileFilter = (req, file, cb) => {
  if (!file.mimetype.startsWith('image/')) {
    return cb(new ApiError(StatusCodes.BAD_REQUEST, 'Only image files are allowed'));
  }
  cb(null, true);
};

export const uploadProductImages = multer({
  storage: createStorage('products'),
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
}).array('images', 10);

export const uploadAvatar = multer({
  storage: createStorage('avatars'),
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 },
}).single('avatar');

export const uploadReviewImages = multer({
  storage: createStorage('reviews'),
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
}).array('images', 5);

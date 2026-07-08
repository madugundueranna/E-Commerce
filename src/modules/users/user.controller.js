import User from './user.model.js';
import cloudinary from '../../config/cloudinary.js';
import { cacheRemember, cacheDel } from '../../services/cache.service.js';
import { CACHE_KEYS, CACHE_TTL } from '../../common/Constants.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';

export const getMe = async (req, res, next) => {
  try {
    const user = await cacheRemember(
      CACHE_KEYS.USER(req.user.userId),
      CACHE_TTL.USER,
      async () => {
        const u = await User.findById(req.user._id).populate('defaultAddress').lean();
        const { _id, __v, password, otp, refreshTokens, ...rest } = u;
        return rest;
      }
    );
    sendSuccess(res, { data: { user } });
  } catch (error) {
    next(error);
  }
};

export const updateMe = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (phone !== undefined) updates.phone = phone;

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
    await cacheDel(CACHE_KEYS.USER(req.user.userId));
    sendSuccess(res, { message: 'Profile updated', data: { user: user.toPublic() } });
  } catch (error) {
    next(error);
  }
};

export const updateAvatar = async (req, res, next) => {
  try {
    if (!req.file) throw new ApiError(StatusCodes.BAD_REQUEST, 'Image is required');

    if (req.user.avatar) {
      const publicId = req.user.avatar.split('/').slice(-2).join('/').split('.')[0];
      await cloudinary.uploader.destroy(publicId).catch(() => {});
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: req.file.path },
      { new: true }
    );
    await cacheDel(CACHE_KEYS.USER(req.user.userId));
    sendSuccess(res, { message: 'Avatar updated', data: { avatar: user.avatar } });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.comparePassword(oldPassword))) {
      throw new ApiError(StatusCodes.BAD_REQUEST, 'Current password is incorrect');
    }
    user.password = newPassword;
    user.refreshTokens = [];
    await user.save();
    sendSuccess(res, { message: 'Password changed. Please log in again.' });
  } catch (error) {
    next(error);
  }
};

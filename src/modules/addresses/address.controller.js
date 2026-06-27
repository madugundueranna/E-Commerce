import Address from './address.model.js';
import User from '../users/user.model.js';
import { cacheDel } from '../../services/cache.service.js';
import { CACHE_KEYS } from '../../common/Constants.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';

const sanitize = ({ _id, __v, ...rest }) => rest;

export const getAddresses = async (req, res, next) => {
  try {
    const addresses = await Address.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 }).lean();
    sendSuccess(res, { data: { addresses: addresses.map(sanitize) } });
  } catch (error) {
    next(error);
  }
};

export const createAddress = async (req, res, next) => {
  try {
    const count = await Address.countDocuments({ user: req.user._id });
    const address = await Address.create({ ...req.body, user: req.user._id, isDefault: count === 0 });
    if (count === 0) {
      await User.findByIdAndUpdate(req.user._id, { defaultAddress: address._id });
      await cacheDel(CACHE_KEYS.USER(req.user.userId));
    }
    sendSuccess(res, { statusCode: StatusCodes.CREATED, message: 'Address created', data: { address: sanitize(address.toObject()) } });
  } catch (error) {
    next(error);
  }
};

export const updateAddress = async (req, res, next) => {
  try {
    const address = await Address.findOneAndUpdate(
      { addressId: req.params.addressId, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!address) throw new ApiError(StatusCodes.NOT_FOUND, 'Address not found');
    sendSuccess(res, { message: 'Address updated', data: { address: sanitize(address.toObject()) } });
  } catch (error) {
    next(error);
  }
};

export const deleteAddress = async (req, res, next) => {
  try {
    const address = await Address.findOneAndDelete({ addressId: req.params.addressId, user: req.user._id });
    if (!address) throw new ApiError(StatusCodes.NOT_FOUND, 'Address not found');

    if (address.isDefault) {
      const nextAddr = await Address.findOne({ user: req.user._id });
      if (nextAddr) {
        nextAddr.isDefault = true;
        await nextAddr.save();
        await User.findByIdAndUpdate(req.user._id, { defaultAddress: nextAddr._id });
      } else {
        await User.findByIdAndUpdate(req.user._id, { $unset: { defaultAddress: '' } });
      }
      await cacheDel(CACHE_KEYS.USER(req.user.userId));
    }
    sendSuccess(res, { message: 'Address deleted' });
  } catch (error) {
    next(error);
  }
};

export const setDefaultAddress = async (req, res, next) => {
  try {
    const address = await Address.findOne({ addressId: req.params.addressId, user: req.user._id });
    if (!address) throw new ApiError(StatusCodes.NOT_FOUND, 'Address not found');

    await Address.updateMany({ user: req.user._id }, { isDefault: false });
    address.isDefault = true;
    await address.save();
    await User.findByIdAndUpdate(req.user._id, { defaultAddress: address._id });
    await cacheDel(CACHE_KEYS.USER(req.user.userId));
    sendSuccess(res, { message: 'Default address updated' });
  } catch (error) {
    next(error);
  }
};

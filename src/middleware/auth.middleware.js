import { verifyAccessToken } from '../services/token.service.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import User from '../modules/users/user.model.js';
import StatusCodes from '../common/StatusCodes.js';

const authenticate = asyncHandler(async (req, res, next) => {
  console.log('[AUTH] Request:', req.method, req.originalUrl);

  const authHeader = req.headers.authorization;
  console.log('[AUTH] Authorization header:', authHeader ? authHeader.substring(0, 30) + '...' : 'MISSING');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    console.log('[AUTH] FAIL: No Bearer token');
    throw new ApiError(StatusCodes.UNAUTHORIZED, 'Access token required');
  }

  const token = authHeader.split(' ')[1];
  console.log('[AUTH] Token (first 20 chars):', token.substring(0, 20));

  let decoded;
  try {
    decoded = verifyAccessToken(token);
    console.log('[AUTH] Token decoded OK, user id:', decoded.id, 'role:', decoded.role);
  } catch (err) {
    console.log('[AUTH] FAIL: Token verify error:', err.message);
    throw err;
  }

  const user = await User.findById(decoded.id).select('-password -otp -refreshTokens');
  console.log('[AUTH] DB lookup result:', user ? `found user ${user.userId} active=${user.isActive}` : 'NOT FOUND');

  if (!user || !user.isActive) {
    console.log('[AUTH] FAIL: User not found or inactive');
    throw new ApiError(StatusCodes.UNAUTHORIZED, 'User not found or inactive');
  }

  req.user = user;
  console.log('[AUTH] OK — proceeding as', user.userId);
  next();
});

export default authenticate;

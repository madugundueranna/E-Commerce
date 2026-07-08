import crypto from 'crypto';
import User from '../users/user.model.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../services/token.service.js';
import { emailQueue, notificationQueue } from '../../queues/index.js';
import { EMAIL_JOB_TYPES, NOTIFICATION_JOB_TYPES } from '../../common/Constants.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';

const generateOtp = () => crypto.randomInt(100000, 999999).toString();

export const issueTokens = async (user) => {
  const payload = { id: user._id, role: user.role };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  user.refreshTokens.push(refreshToken);
  await user.save();
  return { accessToken, refreshToken };
};

export const register = async (req, res, next) => {
  try {
    console.log('[REGISTER] Body received:', { name: req.body.name, email: req.body.email, phone: req.body.phone, hasPassword: !!req.body.password });

    const { name, email, phone, password } = req.body;
    const existing = await User.findOne({ email });
    console.log('[REGISTER] Existing user check:', existing ? 'ALREADY EXISTS' : 'no conflict');
    if (existing) throw new ApiError(StatusCodes.CONFLICT, 'Email already registered');

    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + (parseInt(process.env.OTP_TTL_MINUTES) || 10) * 60 * 1000);
    const user = await User.create({ name, email, phone, password, otp: { code: otp, expiresAt } });

    emailQueue.add(EMAIL_JOB_TYPES.OTP, { email, name, otp }).catch((err) => console.error('[REGISTER] OTP email queue error:', err.message));

    sendSuccess(res, { statusCode: StatusCodes.CREATED, message: 'Registration successful. Check your email for OTP.', data: { userId: user.userId } });
    console.log('[REGISTER] Response sent OK');
  } catch (error) {
    console.error('[REGISTER] ERROR caught:', error.message, error.stack?.split('\n')[1]);
    next(error);
  }
};

export const verifyOtp = async (req, res, next) => {
  try {
    const { email, code } = req.body;
    const user = await User.findOne({ email });
    if (!user || !user.otp?.code || user.otp.code !== code || user.otp.expiresAt < new Date()) {
      throw new ApiError(StatusCodes.BAD_REQUEST, 'Invalid or expired OTP');
    }
    user.isVerified = true;
    user.otp = undefined;
    await user.save();
    // Welcome notification
    notificationQueue.add(NOTIFICATION_JOB_TYPES.ACCOUNT, { userId: user._id, subType: 'welcome' }).catch(() => {});
    const { accessToken, refreshToken } = await issueTokens(user);
    sendSuccess(res, { message: 'Email verified successfully', data: { user: user.toPublic(), accessToken, refreshToken } });
  } catch (error) {
    next(error);
  }
};

const OTP_RESEND_COOLDOWN_MS = 60 * 1000;

export const resendOtp = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user || user.isVerified) {
      return sendSuccess(res, { message: 'If the email exists and is unverified, an OTP has been sent.' });
    }

    if (user.otp?.expiresAt) {
      const otpAge = Date.now() - (user.otp.expiresAt.getTime() - (parseInt(process.env.OTP_TTL_MINUTES) || 10) * 60 * 1000);
      if (otpAge < OTP_RESEND_COOLDOWN_MS) {
        throw new ApiError(StatusCodes.TOO_MANY_REQUESTS, 'Please wait 60 seconds before requesting another OTP');
      }
    }

    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + (parseInt(process.env.OTP_TTL_MINUTES) || 10) * 60 * 1000);
    user.otp = { code: otp, expiresAt };
    await user.save();
    console.log(`\n=============================`);
    console.log(`  OTP for ${email}: ${otp}`);
    console.log(`=============================\n`);
    emailQueue.add(EMAIL_JOB_TYPES.OTP, { email, name: user.name, otp }).catch((err) => console.error('OTP email queue error:', err.message));
    sendSuccess(res, { message: 'If the email exists and is unverified, an OTP has been sent.' });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    console.log('[LOGIN] Attempt for email:', email);

    const user = await User.findOne({ email }).select('+password');
    console.log('[LOGIN] User found:', user ? `${user.userId} verified=${user.isVerified} active=${user.isActive} hasPassword=${!!user.password}` : 'NOT FOUND');

    if (!user) {
      console.log('[LOGIN] FAIL: no user with that email');
      throw new ApiError(StatusCodes.UNAUTHORIZED, 'Invalid credentials');
    }

    const passwordMatch = await user.comparePassword(password);
    console.log('[LOGIN] Password match:', passwordMatch);
    if (!passwordMatch) {
      console.log('[LOGIN] FAIL: wrong password');
      throw new ApiError(StatusCodes.UNAUTHORIZED, 'Invalid credentials');
    }

    if (!user.isVerified) {
      console.log('[LOGIN] FAIL: email not verified');
      throw new ApiError(StatusCodes.FORBIDDEN, 'Email not verified');
    }
    if (!user.isActive) {
      console.log('[LOGIN] FAIL: account banned');
      throw new ApiError(StatusCodes.FORBIDDEN, 'Account is banned');
    }

    const { accessToken, refreshToken } = await issueTokens(user);
    console.log('[LOGIN] OK — tokens issued for', user.userId);
    sendSuccess(res, { message: 'Login successful', data: { accessToken, refreshToken, user: user.toPublic() } });
  } catch (error) {
    console.error('[LOGIN] ERROR:', error.message);
    next(error);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) throw new ApiError(StatusCodes.BAD_REQUEST, 'Refresh token required');

    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.id);
    if (!user || !user.refreshTokens.includes(refreshToken)) {
      throw new ApiError(StatusCodes.UNAUTHORIZED, 'Invalid refresh token');
    }

    user.refreshTokens = user.refreshTokens.filter((t) => t !== refreshToken);
    const { accessToken, refreshToken: newRefreshToken } = await issueTokens(user);
    sendSuccess(res, { message: 'Tokens refreshed', data: { accessToken, refreshToken: newRefreshToken } });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) throw new ApiError(StatusCodes.BAD_REQUEST, 'Refresh token required');

    const decoded = verifyRefreshToken(refreshToken);
    await User.updateOne({ _id: decoded.id }, { $pull: { refreshTokens: refreshToken } });
    sendSuccess(res, { message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (user) {
      const otp = generateOtp();
      const expiresAt = new Date(Date.now() + (parseInt(process.env.OTP_TTL_MINUTES) || 10) * 60 * 1000);
      user.otp = { code: otp, expiresAt };
      await user.save();
      emailQueue.add(EMAIL_JOB_TYPES.OTP, { email, name: user.name, otp }).catch((err) => console.error('OTP email queue error:', err.message));
    }
    sendSuccess(res, { message: 'If the email exists, a reset OTP has been sent.' });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { email, code, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !user.otp?.code || user.otp.code !== code || user.otp.expiresAt < new Date()) {
      throw new ApiError(StatusCodes.BAD_REQUEST, 'Invalid or expired OTP');
    }
    user.password = password;
    user.otp = undefined;
    user.refreshTokens = [];
    await user.save();
    // Password reset notification
    notificationQueue.add(NOTIFICATION_JOB_TYPES.ACCOUNT, { userId: user._id, subType: 'password_reset' }).catch(() => {});
    sendSuccess(res, { message: 'Password reset successfully. Please log in again.' });
  } catch (error) {
    next(error);
  }
};

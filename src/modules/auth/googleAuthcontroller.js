import { OAuth2Client } from 'google-auth-library';
import User from '../users/user.model.js';
import { issueTokens } from './auth.controller.js';
import { notificationQueue } from '../../queues/index.js';
import { NOTIFICATION_JOB_TYPES } from '../../common/Constants.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Mobile/native Google Sign-In flow: the client verifies the user with
// Google's SDK and sends us the resulting ID token; we verify it server-side
// and mint our own JWT pair, reusing the same issueTokens() as email/password login.
export const googleLogin = async (req, res, next) => {
  try {
    const { idToken } = req.body;
    if (!idToken) throw new ApiError(StatusCodes.BAD_REQUEST, 'Google ID token is required');
    if (!process.env.GOOGLE_CLIENT_ID) {
      throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, 'Google Sign-In is not configured');
    }

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch {
      throw new ApiError(StatusCodes.UNAUTHORIZED, 'Invalid or expired Google token');
    }

    const { sub: googleId, email, name, picture, email_verified: emailVerified } = payload;
    if (!email) throw new ApiError(StatusCodes.BAD_REQUEST, 'Google account has no email');
    if (!emailVerified) throw new ApiError(StatusCodes.FORBIDDEN, 'Google email is not verified');

    let user = await User.findOne({ $or: [{ googleId }, { email }] });
    const isNewUser = !user;

    if (!user) {
      user = await User.create({
        name: name || 'Google User',
        email,
        googleId,
        avatar: picture,
        authProvider: 'google',
        isVerified: true,
      });
      notificationQueue
        .add(NOTIFICATION_JOB_TYPES.ACCOUNT, { userId: user._id, subType: 'welcome' })
        .catch(() => {});
    } else if (!user.googleId) {
      // Existing email/password account signing in with Google for the first time — link it.
      user.googleId = googleId;
      if (!user.avatar && picture) user.avatar = picture;
      user.isVerified = true;
      await user.save();
    }

    if (!user.isActive) throw new ApiError(StatusCodes.FORBIDDEN, 'Account is banned');

    const { accessToken, refreshToken } = await issueTokens(user);

    sendSuccess(res, {
      message: isNewUser ? 'Account created with Google' : 'Login successful',
      data: {
        accessToken,
        refreshToken,
        user: user.toPublic(),
        isNewUser,
        profileComplete: user.isProfileComplete(),
      },
    });
  } catch (error) {
    next(error);
  }
};

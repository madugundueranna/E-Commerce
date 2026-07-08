import { OAuth2Client } from 'google-auth-library';
import User from '../users/user.model.js';
import { issueTokens } from './auth.controller.js';
import { notificationQueue } from '../../queues/index.js';
import { NOTIFICATION_JOB_TYPES } from '../../common/Constants.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET
);

// Verifies a Google ID token and returns its trusted payload — the frontend
// never gets to assert its own name/email/picture, only Google's signed claims are used.
const verifyGoogleIdToken = async (idToken) => {
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    return ticket.getPayload();
  } catch {
    throw new ApiError(StatusCodes.UNAUTHORIZED, 'Invalid or expired Google token');
  }
};

// Expo Go can't register a stable native redirect URI with Google, so it
// authenticates via the authorization-code flow through Expo's redirect
// proxy and hands us a `code` instead of an `idToken`. We exchange that code
// for tokens ourselves (using our client secret, which never touches the
// app), then verify the resulting id_token exactly like the direct-idToken path.
const exchangeCodeForIdToken = async (code, redirectUri) => {
  if (!redirectUri) throw new ApiError(StatusCodes.BAD_REQUEST, 'redirectUri is required with an authorization code');
  try {
    const { tokens } = await googleClient.getToken({ code, redirect_uri: redirectUri });
    if (!tokens.id_token) throw new Error('No id_token in token exchange response');
    return tokens.id_token;
  } catch {
    throw new ApiError(StatusCodes.UNAUTHORIZED, 'Invalid or expired Google authorization code');
  }
};

// Find-or-create the user from a trusted Google payload, then issue our own
// JWT pair — the same issueTokens() used by email/password login/register.
const loginOrCreateFromGooglePayload = async (payload) => {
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
  return {
    accessToken,
    refreshToken,
    user: user.toPublic(),
    isNewUser,
    profileComplete: user.isProfileComplete(),
  };
};

// Accepts either:
//  - { idToken }                 — direct ID token (native Google Sign-In SDK / dev builds)
//  - { code, redirectUri }       — authorization code (Expo Go, via the redirect proxy)
export const googleLogin = async (req, res, next) => {
  try {
    if (!process.env.GOOGLE_CLIENT_ID) {
      throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, 'Google Sign-In is not configured');
    }

    const { idToken, code, redirectUri } = req.body;
    if (!idToken && !code) {
      throw new ApiError(StatusCodes.BAD_REQUEST, 'Google idToken or authorization code is required');
    }

    const resolvedIdToken = idToken || (await exchangeCodeForIdToken(code, redirectUri));
    const payload = await verifyGoogleIdToken(resolvedIdToken);
    const result = await loginOrCreateFromGooglePayload(payload);

    sendSuccess(res, {
      message: result.isNewUser ? 'Account created with Google' : 'Login successful',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

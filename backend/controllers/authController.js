import { userModel } from '../models/userModel.js';
import { signToken } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { providerSettings, verifyApple, verifyGoogle } from '../services/socialAuth.js';

const authResponse = (res, status, user) =>
  res.status(status).json({ success: true, token: signToken(user), user });

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (await userModel.emailExists(email)) throw ApiError.conflict('An account with this email already exists.');
  const user = await userModel.create({ name, email, password });
  authResponse(res, 201, user);
});

export const login = asyncHandler(async (req, res) => {
  const user = await userModel.verifyCredentials(req.body.email, req.body.password);
  if (!user) throw ApiError.unauthorized('Email or password is incorrect.');
  authResponse(res, 200, user);
});

export const me = (req, res) => res.json({ success: true, user: req.user });

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, homeCity, phone, preferences = {} } = req.body;
  const user = await userModel.update(req.user.id, {
    name,
    homeCity,
    phone,
    interests: preferences.interests,
    travelStyle: preferences.travelStyle,
  });
  res.json({ success: true, user });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (currentPassword === newPassword) {
    throw ApiError.badRequest('Choose a new password that is different from your current one.', [
      { field: 'newPassword', message: 'Choose a password different from your current one.' },
    ]);
  }
  const result = await userModel.changePassword(req.user.id, currentPassword, newPassword);
  if (result.error === 'no-password') {
    throw ApiError.badRequest('Your account signs in with Google or Apple, so it has no ANVORA password to change.');
  }
  if (result.error === 'wrong-password') {
    throw ApiError.badRequest('Your current password is incorrect.', [
      { field: 'currentPassword', message: 'Your current password is incorrect.' },
    ]);
  }
  // A fresh token keeps this device signed in; older tokens on other devices stop working.
  authResponse(res, 200, result.user);
});

export const providers = (req, res) => res.json({ success: true, ...providerSettings() });

const socialSignIn = async (res, profile) => {
  const user = await userModel.findOrCreateSocial(profile);
  if (!user) {
    throw ApiError.conflict(
      profile.email
        ? 'An account with this email already exists. Log in with your email and password.'
        : 'Your sign-in did not share an email address, so we could not make an account.'
    );
  }
  authResponse(res, 200, user);
};

export const googleSignIn = asyncHandler(async (req, res) => socialSignIn(res, await verifyGoogle(req.body.accessToken)));

export const appleSignIn = asyncHandler(async (req, res) =>
  socialSignIn(res, await verifyApple(req.body.idToken, req.body.name))
);

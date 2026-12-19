import { Router } from 'express';
import { body } from 'express-validator';
import { rateLimit } from 'express-rate-limit';
import { register, login, me, updateProfile, changePassword, providers, googleSignIn, appleSignIn } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: { success: false, message: 'Too many attempts. Please wait a few minutes and try again.' },
});

const email = body('email').trim().isEmail().withMessage('Enter a valid email address.').normalizeEmail();

router.post(
  '/register',
  authLimiter,
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2–60 characters.'),
  email,
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters.')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain a letter.')
    .matches(/\d/)
    .withMessage('Password must contain a number.'),
  validate,
  register
);

router.post(
  '/login',
  authLimiter,
  email,
  body('password').notEmpty().withMessage('Enter your password.'),
  validate,
  login
);

router.get('/providers', providers);
router.post('/google', authLimiter, body('accessToken').isString().notEmpty().withMessage('Missing Google sign-in.'), validate, googleSignIn);
router.post(
  '/apple',
  authLimiter,
  body('idToken').isString().notEmpty().withMessage('Missing Apple sign-in.'),
  body('name').optional().isString().isLength({ max: 120 }),
  validate,
  appleSignIn
);

router.get('/me', protect, me);

router.patch(
  '/me',
  protect,
  body('name').optional().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2–60 characters.'),
  body('homeCity').optional().trim().isLength({ max: 60 }),
  body('phone')
    .optional()
    .isString()
    .trim()
    .matches(/^$|^\+?[0-9][0-9 ()-]{5,18}[0-9]$/)
    .withMessage('Phone number must be 7–20 digits, with + and spaces if you like.'),
  body('preferences.travelStyle').optional().isIn(['budget', 'standard', 'luxury']),
  body('preferences.interests').optional().isArray({ max: 12 }),
  validate,
  updateProfile
);

router.post(
  '/me/password',
  authLimiter,
  protect,
  body('currentPassword').isString().notEmpty().withMessage('Enter your current password.'),
  body('newPassword')
    .isString()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters.')
    .isLength({ max: 72 })
    .withMessage('Password must be 72 characters or fewer.')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain a letter.')
    .matches(/\d/)
    .withMessage('Password must contain a number.'),
  validate,
  changePassword
);

export default router;

import { Router } from 'express';
import { body } from 'express-validator';
import { rateLimit } from 'express-rate-limit';
import { getJourneyPlaces, estimateJourney } from '../controllers/journeyController.js';
import { validate } from '../middleware/validate.js';
import { env } from '../config/env.js';

const router = Router();
const placeRule = (field, message) => body(field).isString().trim().matches(/^[a-z0-9-]{2,60}$/).withMessage(message);

router.get('/places', getJourneyPlaces);

router.post(
  '/estimate',
  rateLimit({ windowMs: 60_000, limit: env.nodeEnv === 'test' ? 1000 : 60, message: { success: false, message: 'Too many requests. Please wait a minute.' } }),
  placeRule('from', 'Choose where you start.'),
  placeRule('to', 'Choose where you are going.'),
  body('travellers').isInt({ min: 1, max: 20 }).withMessage('Travellers must be between 1 and 20.').toInt(),
  body('returnTrip').optional().isBoolean().withMessage('Choose one way or return.').toBoolean(),
  body('budget').optional({ values: 'falsy' }).isFloat({ min: 100, max: 10_000_000 }).withMessage('Budget must be between ₹100 and ₹1,00,00,000.').toFloat(),
  body('days').optional({ values: 'falsy' }).isInt({ min: 0, max: 30 }).withMessage('Days must be between 0 and 30.').toInt(),
  validate,
  estimateJourney
);

export default router;

import { Router } from 'express';
import { body, param } from 'express-validator';
import { rateLimit } from 'express-rate-limit';
import {
  generateTrip,
  saveTrip,
  listMyTrips,
  getTrip,
  updateTrip,
  deleteTrip,
} from '../controllers/tripController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const INTERESTS = [
  'heritage', 'culture', 'spiritual', 'nature', 'beaches', 'adventure',
  'food', 'shopping', 'nightlife', 'wellness', 'photography',
];

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  message: { success: false, message: 'You are generating trips very quickly. Please wait a minute.' },
});

const today = () => new Date(new Date().toDateString());

const tripInputRules = [
  body('destination').trim().isLength({ min: 2, max: 60 }).withMessage('Choose a destination.'),
  body('startDate')
    .isISO8601()
    .withMessage('Choose a valid start date.')
    .custom((v) => new Date(v) >= today())
    .withMessage('Start date cannot be in the past.'),
  body('endDate')
    .isISO8601()
    .withMessage('Choose a valid end date.')
    .custom((v, { req }) => new Date(v) >= new Date(req.body.startDate))
    .withMessage('End date must be on or after the start date.'),
  body('travellers').isInt({ min: 1, max: 20 }).withMessage('Travellers must be between 1 and 20.').toInt(),
  body('budget')
    .isFloat({ min: 1000, max: 10_000_000 })
    .withMessage('Budget must be between ₹1,000 and ₹1,00,00,000.')
    .toFloat(),
  body('travelStyle').optional({ values: 'falsy' }).isIn(['budget', 'standard', 'luxury']).withMessage('Unknown travel style.'),
  body('interests').optional().isArray({ max: 8 }).withMessage('Choose up to 8 interests.'),
  body('interests.*').isIn(INTERESTS).withMessage('Unknown interest.'),
];

router.post('/generate', aiLimiter, tripInputRules, validate, generateTrip);

router.use(protect);

router.get('/', listMyTrips);
router.post(
  '/',
  body('destinationName').trim().notEmpty().withMessage('Destination is required.'),
  body('startDate').isISO8601().withMessage('Start date is required.'),
  body('endDate').isISO8601().withMessage('End date is required.'),
  body('travellers').isInt({ min: 1, max: 50 }).toInt(),
  body('budget').isFloat({ min: 0 }).toFloat(),
  body('plan.days').isArray({ min: 1, max: 14 }).withMessage('A trip plan with 1–14 days is required.'),
  body('endDate').custom((v, { req }) => v >= req.body.startDate).withMessage('End date must be on or after the start date.'),
  body('title').optional().trim().isLength({ max: 120 }).withMessage('Title must be 120 characters or fewer.'),
  body('travelStyle').optional().isIn(['budget', 'standard', 'luxury']),
  body('interests').optional().isArray({ max: 12 }),
  body('source').isIn(['ai', 'demo']),
  validate,
  saveTrip
);

const idRule = param('id').isUUID().withMessage('Invalid trip id.');
router.get('/:id', idRule, validate, getTrip);
router.patch(
  '/:id',
  idRule,
  body('title').optional().trim().isLength({ min: 2, max: 120 }),
  body('status').optional().isIn(['planned', 'completed', 'cancelled']),
  body('plan').optional().isObject().withMessage('The trip plan is incomplete.'),
  body('plan.days')
    .if(body('plan').exists())
    .isArray({ min: 1, max: 14 })
    .withMessage('A trip plan needs 1–14 days.'),
  validate,
  updateTrip
);
router.delete('/:id', idRule, validate, deleteTrip);

export default router;

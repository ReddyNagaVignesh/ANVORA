import { Router } from 'express';
import { query } from 'express-validator';
import { listDestinations, getDestination } from '../controllers/destinationController.js';
import { CATEGORIES } from '../models/destinationModel.js';
import { validate } from '../middleware/validate.js';
import { AUDIENCES } from '../data/audience.js';

const router = Router();

router.get(
  '/',
  query('q').optional().isString().isLength({ max: 60 }),
  query('category').optional().isIn(CATEGORIES).withMessage('Unknown category.'),
  query('month').optional().isInt({ min: 1, max: 12 }).withMessage('Month must be 1–12.'),
  query('audience').optional().isIn(AUDIENCES).withMessage('Audience must be children, adults or both.'),
  validate,
  listDestinations
);
router.get('/:slug', getDestination);

export default router;

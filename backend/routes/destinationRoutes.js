import { Router } from 'express';
import { query } from 'express-validator';
import { listDestinations, getDestination } from '../controllers/destinationController.js';
import { CATEGORIES } from '../models/destinationModel.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get(
  '/',
  query('q').optional().isString().isLength({ max: 60 }),
  query('category').optional().isIn(CATEGORIES).withMessage('Unknown category.'),
  query('month').optional().isInt({ min: 1, max: 12 }).withMessage('Month must be 1–12.'),
  validate,
  listDestinations
);
router.get('/:slug', getDestination);

export default router;

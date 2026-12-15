import { Router } from 'express';
import { query } from 'express-validator';
import { getMapConfig, getMapPlaces } from '../controllers/mapController.js';
import { CATEGORIES } from '../models/destinationModel.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/config', getMapConfig);
router.get(
  '/places',
  query('q').optional().isString().isLength({ max: 60 }),
  query('category').optional().isIn(CATEGORIES).withMessage('Unknown category.'),
  query('region').optional().isString().isLength({ max: 30 }),
  query('month').optional().isInt({ min: 1, max: 12 }).withMessage('Month must be 1–12.'),
  validate,
  getMapPlaces
);

export default router;

import { validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

/** Runs after express-validator chains and turns failures into one 400 response. */
export function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  // Only the first error per field, so the user sees one clear message per input.
  const details = result
    .array({ onlyFirstError: true })
    .map((e) => ({ field: e.path, message: e.msg }));
  next(ApiError.badRequest(details[0].message, details));
}

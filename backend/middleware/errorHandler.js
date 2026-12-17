import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';

export function notFound(req, res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} does not exist.`));
}

// PostgreSQL error codes: https://www.postgresql.org/docs/current/errcodes-appendix.html
const PG_ERRORS = {
  23505: [409, 'That value is already in use.'],
  23514: [400, 'Some values are not allowed.'],
  23503: [400, 'A related record does not exist.'],
  23502: [400, 'A required value is missing.'],
  '22P02': [400, 'A value has the wrong format.'],
  22007: [400, 'A date is not valid.'],
  22008: [400, 'A date is out of range.'],
  22001: [400, 'A value is too long.'],
};
const DB_DOWN = new Set(['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'ECONNRESET', '57P01', '53300']);

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message || 'Something went wrong.';
  const details = err.details;

  if (PG_ERRORS[err.code]) {
    [status, message] = PG_ERRORS[err.code];
    if (err.code === '23505' && /email/.test(err.constraint || err.detail || '')) {
      message = 'An account with this email already exists.';
    }
  } else if (DB_DOWN.has(err.code) || /Connection terminated|timeout exceeded when trying to connect/i.test(err.message)) {
    status = 503;
    message = 'The database is unavailable right now. Please try again in a moment.';
    console.error('[db]', err.message);
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON.';
  }

  if (status >= 500 && status !== 503) {
    console.error(err);
    if (env.isProd) message = 'Something went wrong on our side. Please try again.';
  }

  // Never let the CDN keep an error, even on a route whose good answers it caches.
  res.set('Cache-Control', 'no-store');
  res.status(status).json({ success: false, message, ...(details ? { details } : {}) });
}

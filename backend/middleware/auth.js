import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { userModel } from '../models/userModel.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';

const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readToken(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
}

/** Returns the token's user, or null for an invalid/expired token. Database errors still propagate. */
async function userFromToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    return null;
  }
  if (typeof payload.sub !== 'string' || !UUID_RX.test(payload.sub)) return null;
  const found = await userModel.findForToken(payload.sub);
  if (!found) return null;
  // A password change signs out every device that signed in before it.
  if (found.passwordChangedAt && (payload.iat || 0) * 1000 < new Date(found.passwordChangedAt).getTime()) return null;
  return found.user;
}

/** Requires a valid JWT; sets req.user. */
export const protect = asyncHandler(async (req, res, next) => {
  const token = readToken(req);
  if (!token) throw ApiError.unauthorized();
  const user = await userFromToken(token);
  if (!user) throw ApiError.unauthorized('Your session has expired. Please log in again.');
  req.user = user;
  next();
});

/** Sets req.user when a valid JWT is present, but never blocks the request. */
export const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = readToken(req);
  if (token) req.user = await userFromToken(token);
  next();
});

export const signToken = (user) =>
  jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

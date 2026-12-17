// Checks a Google or Apple sign-in on the server, so the browser can't simply claim to be someone.
// Google: the browser gets an access token from Google's popup; we ask Google who it belongs to and
// that it was issued to our client id. Apple: the browser gets a signed id token; we check Apple's
// signature, issuer, audience and expiry. Neither needs a client secret or private key.
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

let fetchImpl = (...args) => fetch(...args);
/** Tests swap in a fake fetch so they never call Google or Apple. */
export const setFetchForTests = (fn) => {
  fetchImpl = fn || ((...args) => fetch(...args));
  appleKeys = null;
};

const getJson = async (url, init) => {
  let res;
  try {
    res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(8000) });
  } catch {
    throw new ApiError(502, 'Could not reach the sign-in service. Please try again.');
  }
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
};

const rejected = () => ApiError.unauthorized('That sign-in could not be confirmed. Please try again.');

export async function verifyGoogle(accessToken) {
  const clientId = env.social.googleClientId;
  if (!clientId) throw ApiError.badRequest('Google sign-in is not set up yet.');
  if (typeof accessToken !== 'string' || accessToken.length < 20 || accessToken.length > 4096) throw rejected();

  const info = await getJson(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`);
  if (!info.ok || (info.data.aud !== clientId && info.data.azp !== clientId) || !(Number(info.data.expires_in) > 0)) {
    throw rejected();
  }
  const profile = await getJson('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const p = profile.data;
  if (!profile.ok || !p.sub || p.sub !== info.data.sub || !p.email) throw rejected();
  return {
    provider: 'google',
    providerId: String(p.sub),
    email: String(p.email).toLowerCase(),
    emailVerified: p.email_verified === true || p.email_verified === 'true',
    name: p.name || p.given_name || '',
    avatar: typeof p.picture === 'string' && p.picture.startsWith('https://') ? p.picture : null,
  };
}

let appleKeys = null; // { at, keys }
async function appleKey(kid) {
  const fresh = appleKeys && Date.now() - appleKeys.at < 60 * 60 * 1000;
  if (!fresh || !appleKeys.keys.some((k) => k.kid === kid)) {
    const r = await getJson('https://appleid.apple.com/auth/keys');
    if (!r.ok || !Array.isArray(r.data.keys)) throw new ApiError(502, 'Could not reach Apple. Please try again.');
    appleKeys = { at: Date.now(), keys: r.data.keys };
  }
  const jwk = appleKeys.keys.find((k) => k.kid === kid);
  if (!jwk) throw rejected();
  return crypto.createPublicKey({ key: jwk, format: 'jwk' });
}

export async function verifyApple(idToken, name) {
  const clientId = env.social.appleServicesId;
  if (!clientId) throw ApiError.badRequest('Apple sign-in is not set up yet.');
  if (typeof idToken !== 'string' || idToken.length > 8192) throw rejected();
  const decoded = jwt.decode(idToken, { complete: true });
  if (!decoded?.header?.kid) throw rejected();
  const key = await appleKey(decoded.header.kid);
  let claims;
  try {
    claims = jwt.verify(idToken, key, { algorithms: ['RS256'], issuer: 'https://appleid.apple.com', audience: clientId });
  } catch {
    throw rejected();
  }
  return {
    provider: 'apple',
    providerId: String(claims.sub),
    email: claims.email ? String(claims.email).toLowerCase() : '',
    emailVerified: claims.email_verified === true || claims.email_verified === 'true',
    // Apple sends the name to the browser once, on the first sign-in only.
    name: typeof name === 'string' ? name : '',
    avatar: null,
  };
}

/** Public settings the login page needs. Ids only, never secrets. */
export function providerSettings() {
  const { googleClientId, appleServicesId, appleRedirectUri } = env.social;
  const firstClient = env.clientUrl.split(',')[0].trim().replace(/\/+$/, '');
  return {
    google: googleClientId ? { clientId: googleClientId } : null,
    apple: appleServicesId ? { clientId: appleServicesId, redirectUri: appleRedirectUri || `${firstClient}/login` } : null,
  };
}

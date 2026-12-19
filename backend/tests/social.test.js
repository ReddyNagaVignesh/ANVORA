// Sign in with Google and Apple. Google and Apple are never called: a fake fetch answers for them.
import 'dotenv/config';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.AI_PROVIDER = 'demo';
process.env.DB_SCHEMA = 'atp_social_test';
process.env.GOOGLE_CLIENT_ID = 'test-client.apps.googleusercontent.com';
process.env.APPLE_SERVICES_ID = 'com.anvora.test';
const skip = process.env.DATABASE_URL ? false : 'DATABASE_URL not set in backend/.env';
const t = (name, fn) => test(name, { skip }, fn);

let db, social, server, base;
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const appleJwk = { ...publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' };

// Google tokens this fake knows: token -> profile.
const googleTokens = {
  'good-token-aaaaaaaaaaaaaaaaaaaa': { sub: 'g-1', email: 'new.google@example.com', email_verified: true, name: 'Asha Rao', aud: process.env.GOOGLE_CLIENT_ID },
  'link-token-aaaaaaaaaaaaaaaaaaaa': { sub: 'g-2', email: 'emailuser@example.com', email_verified: true, name: 'Email User', aud: process.env.GOOGLE_CLIENT_ID },
  'other-app-aaaaaaaaaaaaaaaaaaaaa': { sub: 'g-3', email: 'x@example.com', email_verified: true, name: 'X', aud: 'someone-else.apps.googleusercontent.com' },
  'unverified-aaaaaaaaaaaaaaaaaaaa': { sub: 'g-4', email: 'emailuser@example.com', email_verified: false, name: 'Imposter', aud: process.env.GOOGLE_CLIENT_ID },
};
const json = (status, data) => ({ ok: status < 400, status, json: async () => data });
const fakeFetch = async (url, init = {}) => {
  const u = new URL(url);
  if (u.hostname === 'oauth2.googleapis.com') {
    const p = googleTokens[u.searchParams.get('access_token')];
    return p ? json(200, { aud: p.aud, azp: p.aud, sub: p.sub, expires_in: '3500' }) : json(400, { error: 'invalid_token' });
  }
  if (u.hostname === 'openidconnect.googleapis.com') {
    const token = (init.headers?.Authorization || '').replace('Bearer ', '');
    const p = googleTokens[token];
    return p ? json(200, { sub: p.sub, email: p.email, email_verified: p.email_verified, name: p.name }) : json(401, {});
  }
  if (u.hostname === 'appleid.apple.com') return json(200, { keys: [appleJwk] });
  throw new Error('unexpected fetch ' + url);
};
const appleToken = (claims, opts = {}) =>
  jwt.sign({ sub: 'a-1', email: 'relay@privaterelay.appleid.com', email_verified: 'true', ...claims }, opts.key || privateKey, {
    algorithm: 'RS256', keyid: 'k1', issuer: opts.iss || 'https://appleid.apple.com', audience: opts.aud || process.env.APPLE_SERVICES_ID, expiresIn: '5m',
  });

const api = async (path, body) => {
  const res = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json() };
};

before(async () => {
  if (skip) return;
  db = await import('../config/db.js');
  await db.connectDB();
  await db.query('DROP SCHEMA IF EXISTS "atp_social_test" CASCADE');
  await db.migrate();
  await db.migrate(); // running it twice must be safe
  social = await import('../services/socialAuth.js');
  social.setFetchForTests(fakeFetch);
  const { createApp } = await import('../app.js');
  server = createApp().listen(0);
  base = `http://localhost:${server.address().port}/api`;
});

after(async () => {
  if (skip) return;
  server.close();
  await db.query('DROP SCHEMA IF EXISTS "atp_social_test" CASCADE');
  await db.disconnectDB();
});

t('login page learns which providers are on, ids only', async () => {
  const { status, data } = await api('/auth/providers');
  assert.equal(status, 200);
  assert.equal(data.google.clientId, process.env.GOOGLE_CLIENT_ID);
  assert.equal(data.apple.clientId, process.env.APPLE_SERVICES_ID);
  assert.match(data.apple.redirectUri, /\/login$/);
});

t('Google sign-in makes a new account and signs in again to the same one', async () => {
  const a = await api('/auth/google', { accessToken: 'good-token-aaaaaaaaaaaaaaaaaaaa' });
  assert.equal(a.status, 200);
  assert.ok(a.data.token);
  assert.equal(a.data.user.email, 'new.google@example.com');
  assert.equal(a.data.user.name, 'Asha Rao');
  const b = await api('/auth/google', { accessToken: 'good-token-aaaaaaaaaaaaaaaaaaaa' });
  assert.equal(b.data.user.id, a.data.user.id);
  const me = await fetch(base + '/auth/me', { headers: { Authorization: `Bearer ${b.data.token}` } }).then((r) => r.json());
  assert.equal(me.user.id, a.data.user.id);
  assert.equal(me.user.hasPassword, false);
  // A Google-only account has no password, so there is nothing to change and no way to set one here.
  const change = await fetch(base + '/auth/me/password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${b.data.token}` },
    body: JSON.stringify({ currentPassword: 'anything1', newPassword: 'journey2027' }),
  });
  assert.equal(change.status, 400);
});

t('Google sign-in with a verified email joins the existing email account, and the password still works', async () => {
  const reg = await api('/auth/register', { name: 'Email User', email: 'emailuser@example.com', password: 'secret123' });
  assert.equal(reg.status, 201);
  const g = await api('/auth/google', { accessToken: 'link-token-aaaaaaaaaaaaaaaaaaaa' });
  assert.equal(g.status, 200);
  assert.equal(g.data.user.id, reg.data.user.id);
  const pw = await api('/auth/login', { email: 'emailuser@example.com', password: 'secret123' });
  assert.equal(pw.status, 200);
  assert.equal(pw.data.user.id, reg.data.user.id);
});

t('Google sign-in is refused for another app, an unknown token, or an unverified email on an existing account', async () => {
  assert.equal((await api('/auth/google', { accessToken: 'other-app-aaaaaaaaaaaaaaaaaaaaa' })).status, 401);
  assert.equal((await api('/auth/google', { accessToken: 'made-up-token-aaaaaaaaaaaaaaaaa' })).status, 401);
  assert.equal((await api('/auth/google', { accessToken: 'unverified-aaaaaaaaaaaaaaaaaaaa' })).status, 409);
  assert.equal((await api('/auth/google', {})).status, 400);
});

t('Apple sign-in checks the signature and makes or finds the account', async () => {
  const first = await api('/auth/apple', { idToken: appleToken({}), name: 'Ravi Kumar' });
  assert.equal(first.status, 200);
  assert.equal(first.data.user.name, 'Ravi Kumar');
  // Later sign-ins have no name and may have no email; the Apple id still finds the account.
  const again = await api('/auth/apple', { idToken: appleToken({ email: undefined }) });
  assert.equal(again.status, 200);
  assert.equal(again.data.user.id, first.data.user.id);
});

t('Apple sign-in is refused when signed by someone else or meant for another app', async () => {
  const { privateKey: wrong } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  assert.equal((await api('/auth/apple', { idToken: appleToken({ sub: 'a-9' }, { key: wrong }) })).status, 401);
  assert.equal((await api('/auth/apple', { idToken: appleToken({ sub: 'a-9' }, { aud: 'com.other.app' }) })).status, 401);
  assert.equal((await api('/auth/apple', { idToken: appleToken({ sub: 'a-9' }, { iss: 'https://evil.example' }) })).status, 401);
  assert.equal((await api('/auth/apple', { idToken: 'not-a-token' })).status, 401);
});

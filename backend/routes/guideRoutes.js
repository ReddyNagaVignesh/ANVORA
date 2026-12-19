import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { rateLimit } from 'express-rate-limit';
import { getPlaces, getWeather, getSafety, getPhrases, translatePhrase, speakPhrase, transcribeSpeech, estimateBudget } from '../controllers/guideController.js';
import { TRANSLATE_CODES } from '../services/translator.js';
import { chat, chatStatus, sendContact } from '../controllers/miscController.js';
import { optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { env } from '../config/env.js';

const router = Router();
const slugRule = (p) => p.trim().matches(/^[a-z0-9-]{2,60}$/).withMessage('Choose a destination.');
const limiter = (limit, message) =>
  rateLimit({ windowMs: 60_000, limit: env.nodeEnv === 'test' ? 1000 : limit, message: { success: false, message } });

// Destination guides (OpenStreetMap places, Open-Meteo weather).
const guideLimiter = limiter(40, 'Too many requests. Please wait a minute.');
router.get(
  '/guide/:slug/places/:kind',
  guideLimiter,
  slugRule(param('slug')),
  param('kind').isIn(['hotels', 'food', 'gems', 'safety']).withMessage('Unknown place type.'),
  validate,
  getPlaces
);
router.get('/guide/:slug/weather', guideLimiter, slugRule(param('slug')), validate, getWeather);

router.get('/safety', slugRule(query('destination')).optional(), validate, getSafety);
router.get('/phrases', slugRule(query('destination')).optional(), validate, getPhrases);
router.post(
  '/phrases/translate',
  limiter(15, 'You are translating very quickly. Please wait a minute.'),
  // Shares the free AI quota with the assistant, so cap each visitor per day too.
  rateLimit({
    windowMs: 24 * 60 * 60_000,
    limit: env.nodeEnv === 'test' ? 10_000 : 100,
    message: { success: false, message: 'You have reached today’s translation limit. The phrases still work, and you can translate again tomorrow.' },
  }),
  body('text').isString().trim().isLength({ min: 1, max: 500 }).withMessage('Type 1–500 characters to translate.'),
  body('from').isIn(TRANSLATE_CODES).withMessage('Choose a language to translate from.'),
  body('to').isIn(TRANSLATE_CODES).withMessage('Choose a language to translate to.'),
  body('to').custom((to, { req }) => to !== req.body.from).withMessage('Choose two different languages.'),
  validate,
  translatePhrase
);
router.get(
  '/phrases/speak',
  limiter(30, 'You are playing sounds very quickly. Please wait a minute.'),
  rateLimit({
    windowMs: 24 * 60 * 60_000,
    limit: env.nodeEnv === 'test' ? 10_000 : 300,
    message: { success: false, message: 'You have reached today’s limit for reading aloud. The pronunciation guide still works.' },
  }),
  query('text').isString().trim().isLength({ min: 1, max: 300 }).withMessage('Text to read aloud must be 1–300 characters.'),
  query('lang').isIn(TRANSLATE_CODES).withMessage('Choose a language.'),
  validate,
  speakPhrase
);
router.post(
  '/phrases/transcribe',
  limiter(10, 'You are using the microphone very quickly. Please wait a minute.'),
  rateLimit({
    windowMs: 24 * 60 * 60_000,
    limit: env.nodeEnv === 'test' ? 10_000 : 60,
    message: { success: false, message: 'You have reached today’s microphone limit. Please type instead.' },
  }),
  body('audio').isString().isLength({ min: 100, max: 900_000 }).matches(/^[A-Za-z0-9+/=]+$/).withMessage('The recording was empty or too long. Please keep it under 15 seconds.'),
  body('lang').isIn(TRANSLATE_CODES).withMessage('Choose a language.'),
  validate,
  transcribeSpeech
);

router.post(
  '/budget/estimate',
  slugRule(body('destination')),
  body('days').isInt({ min: 1, max: 30 }).withMessage('Days must be between 1 and 30.').toInt(),
  body('travellers').isInt({ min: 1, max: 20 }).withMessage('Travellers must be between 1 and 20.').toInt(),
  body('budget').optional({ values: 'falsy' }).isFloat({ min: 1000, max: 10_000_000 }).withMessage('Budget must be between ₹1,000 and ₹1,00,00,000.').toFloat(),
  validate,
  estimateBudget
);

router.get('/assistant/status', chatStatus);

router.post(
  '/assistant/chat',
  limiter(20, 'You are sending messages very quickly. Please wait a minute.'),
  // The free AI quota is shared by every visitor, so also cap each visitor per day.
  rateLimit({
    windowMs: 24 * 60 * 60_000,
    limit: env.nodeEnv === 'test' ? 10_000 : 50,
    message: { success: false, message: 'You have reached today’s limit for the assistant. Please come back tomorrow.' },
  }),
  body('messages').isArray({ min: 1, max: 30 }).withMessage('Send at least one message.'),
  body('messages.*.role').isIn(['user', 'assistant']),
  body('messages.*.content').isString().trim().isLength({ min: 1, max: 2000 }).withMessage('Messages must be 1–2000 characters.'),
  body('messages').custom((m) => m.at(-1)?.role === 'user').withMessage('The last message must be yours.'),
  validate,
  chat
);

router.post(
  '/contact',
  limiter(5, 'Too many messages. Please wait a minute.'),
  optionalAuth,
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Please enter your name.'),
  body('email').trim().isEmail().withMessage('Please enter a valid email address.').isLength({ max: 254 }),
  body('topic').optional().isIn(['general', 'feedback', 'bug', 'destination', 'partnership']).withMessage('Unknown topic.'),
  body('message').trim().isLength({ min: 10, max: 4000 }).withMessage('Message must be 10–4000 characters.'),
  validate,
  sendContact
);

export default router;

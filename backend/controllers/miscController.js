import { destinationModel } from '../models/destinationModel.js';
import { reply, assistantStatus } from '../services/assistant.js';
import { query, tbl } from '../config/db.js';
import { asyncHandler } from '../utils/ApiError.js';

/** POST /api/assistant/chat — { messages: [{ role, content }] } */
export const chat = asyncHandler(async (req, res) => {
  const destinations = await destinationModel.list();
  const messages = req.body.messages.map((m) => ({ role: m.role, content: String(m.content).trim().slice(0, 2000) }));
  const answer = await reply(messages, destinations);
  res.json({ success: true, ...answer });
});

/** GET /api/assistant/status — which AI answers the chat, and how many places the guide covers. */
export const chatStatus = asyncHandler(async (req, res) => {
  const destinations = await destinationModel.list();
  res.json({ success: true, ...assistantStatus(), destinations: destinations.length });
});

/** POST /api/contact — stores a message from the Contact page. */
export const sendContact = asyncHandler(async (req, res) => {
  const { name, email, topic, message } = req.body;
  await query(
    `INSERT INTO ${tbl('contact_messages')} (name, email, topic, message, user_id) VALUES ($1, $2, $3, $4, $5)`,
    [name.trim(), email.toLowerCase().trim(), topic || 'general', message.trim(), req.user?.id || null]
  );
  res.status(201).json({ success: true, message: 'Thanks, your message has been received.' });
});

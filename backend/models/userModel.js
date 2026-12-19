import bcrypt from 'bcryptjs';
import { query, tbl } from '../config/db.js';

/** Public shape of a user. The password hash never leaves this module. */
const toUser = (r) =>
  r && {
    id: r.id,
    name: r.name,
    email: r.email,
    avatar: r.avatar,
    homeCity: r.home_city,
    phone: r.phone || '',
    hasPassword: Boolean(r.password_hash),
    preferences: { interests: r.interests, travelStyle: r.travel_style },
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };

export const userModel = {
  async create({ name, email, password }) {
    const hash = await bcrypt.hash(password, 12);
    const { rows } = await query(
      `INSERT INTO ${tbl('users')} (name, email, password_hash) VALUES ($1, lower($2), $3) RETURNING *`,
      [name.trim(), email.trim(), hash]
    );
    return toUser(rows[0]);
  },

  async findById(id) {
    const { rows } = await query(`SELECT * FROM ${tbl('users')} WHERE id = $1`, [id]);
    return toUser(rows[0]) || null;
  },

  /** The user for a sign-in token, plus when their password last changed (tokens from before then are refused). */
  async findForToken(id) {
    const { rows } = await query(`SELECT * FROM ${tbl('users')} WHERE id = $1`, [id]);
    return rows[0] ? { user: toUser(rows[0]), passwordChangedAt: rows[0].password_changed_at } : null;
  },

  /**
   * Changes the password after checking the current one. Returns { user } on success, or { error: 'no-password' |
   * 'wrong-password' }. `changedAt` is set to a whole second, so a token signed after it stays valid.
   */
  async changePassword(id, currentPassword, newPassword) {
    const { rows } = await query(`SELECT * FROM ${tbl('users')} WHERE id = $1`, [id]);
    const row = rows[0];
    if (!row?.password_hash) return { error: 'no-password' };
    if (!(await bcrypt.compare(currentPassword, row.password_hash))) return { error: 'wrong-password' };
    const hash = await bcrypt.hash(newPassword, 12);
    const changedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
    const updated = await query(
      `UPDATE ${tbl('users')} SET password_hash = $2, password_changed_at = $3, updated_at = now() WHERE id = $1 RETURNING *`,
      [id, hash, changedAt]
    );
    return { user: toUser(updated.rows[0]) };
  },

  async emailExists(email) {
    const { rowCount } = await query(`SELECT 1 FROM ${tbl('users')} WHERE email = lower($1)`, [email.trim()]);
    return rowCount > 0;
  },

  /** Returns the user when the email and password match, otherwise null. */
  async verifyCredentials(email, password) {
    const { rows } = await query(`SELECT * FROM ${tbl('users')} WHERE email = lower($1)`, [email.trim()]);
    const row = rows[0];
    if (!row?.password_hash) return null;
    return (await bcrypt.compare(password, row.password_hash)) ? toUser(row) : null;
  },

  /**
   * Finds or creates the account for a Google or Apple sign-in. An account already linked to that
   * provider id wins; otherwise a verified email links the sign-in to the existing account with that
   * email; otherwise a new account (with no password) is made.
   */
  async findOrCreateSocial({ provider, providerId, email, emailVerified, name, avatar }) {
    const col = provider === 'apple' ? 'apple_id' : 'google_id';
    const linked = await query(`SELECT * FROM ${tbl('users')} WHERE ${col} = $1`, [providerId]);
    if (linked.rows[0]) return toUser(linked.rows[0]);

    if (!email) return null;
    if (emailVerified) {
      const { rows } = await query(
        `UPDATE ${tbl('users')} SET ${col} = $2, avatar = COALESCE(avatar, $3), updated_at = now()
         WHERE email = lower($1) AND ${col} IS NULL RETURNING *`,
        [email, providerId, avatar]
      );
      if (rows[0]) return toUser(rows[0]);
    }
    if (await this.emailExists(email)) return null;

    let display = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (display.length < 2) display = (email.split('@')[0].replace(/[._-]+/g, ' ').trim() || 'Traveller').slice(0, 60);
    if (display.length < 2) display = 'Traveller';
    const { rows } = await query(
      `INSERT INTO ${tbl('users')} (name, email, ${col}, avatar) VALUES ($1, lower($2), $3, $4) RETURNING *`,
      [display, email, providerId, avatar]
    );
    return toUser(rows[0]);
  },

  /** Updates only the fields provided. */
  async update(id, { name, homeCity, interests, travelStyle, phone }) {
    // phone: undefined keeps it, '' clears it.
    const { rows } = await query(
      `UPDATE ${tbl('users')} SET
         name = COALESCE($2, name),
         home_city = COALESCE($3, home_city),
         interests = COALESCE($4, interests),
         travel_style = COALESCE($5, travel_style),
         phone = CASE WHEN $6::text IS NULL THEN phone ELSE NULLIF($6, '') END,
         updated_at = now()
       WHERE id = $1 RETURNING *`,
      [id, name ?? null, homeCity ?? null, interests ?? null, travelStyle ?? null, phone ?? null]
    );
    return toUser(rows[0]);
  },
};

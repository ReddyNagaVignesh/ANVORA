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

  /** Updates only the fields provided. */
  async update(id, { name, homeCity, interests, travelStyle }) {
    const { rows } = await query(
      `UPDATE ${tbl('users')} SET
         name = COALESCE($2, name),
         home_city = COALESCE($3, home_city),
         interests = COALESCE($4, interests),
         travel_style = COALESCE($5, travel_style),
         updated_at = now()
       WHERE id = $1 RETURNING *`,
      [id, name ?? null, homeCity ?? null, interests ?? null, travelStyle ?? null]
    );
    return toUser(rows[0]);
  },
};

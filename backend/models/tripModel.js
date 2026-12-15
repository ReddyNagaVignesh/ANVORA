import { query, tbl } from '../config/db.js';

const columns = (planExpr = 't.plan') => `
  t.id, t.user_id, t.destination_name, t.title, t.start_date, t.end_date, t.travellers, t.budget,
  t.travel_style, t.interests, ${planExpr} AS plan, t.source, t.provider, t.status, t.created_at, t.updated_at,
  d.slug AS d_slug, d.image AS d_image, d.lat AS d_lat, d.lng AS d_lng`;

const from = () => `${tbl('trips')} t LEFT JOIN ${tbl('destinations')} d ON d.id = t.destination_id`;

const toTrip = (r) =>
  r && {
    id: r.id,
    user: r.user_id,
    destination: r.d_slug ? { slug: r.d_slug, image: r.d_image, coordinates: { lat: r.d_lat, lng: r.d_lng } } : null,
    destinationName: r.destination_name,
    title: r.title,
    startDate: r.start_date,
    endDate: r.end_date,
    travellers: r.travellers,
    budget: r.budget,
    travelStyle: r.travel_style,
    interests: r.interests,
    plan: r.plan,
    source: r.source,
    provider: r.provider,
    status: r.status,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };

export const tripModel = {
  async create(userId, t) {
    const { rows } = await query(
      `INSERT INTO ${tbl('trips')}
         (user_id, destination_id, destination_name, title, start_date, end_date, travellers, budget,
          travel_style, interests, plan, source, provider)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
      [
        userId, t.destinationId ?? null, t.destinationName, t.title, t.startDate, t.endDate, t.travellers,
        t.budget, t.travelStyle || 'standard', t.interests || [], JSON.stringify(t.plan), t.source, t.provider ?? null,
      ]
    );
    return this.findOwned(rows[0].id, userId);
  },

  /** The user's trips, newest first, without the (large) day-by-day plan. */
  async listByUser(userId) {
    const { rows } = await query(
      `SELECT ${columns(`t.plan - 'days'`)} FROM ${from()} WHERE t.user_id = $1 ORDER BY t.start_date DESC, t.created_at DESC`,
      [userId]
    );
    return rows.map(toTrip);
  },

  async findOwned(id, userId) {
    const { rows } = await query(`SELECT ${columns()} FROM ${from()} WHERE t.id = $1 AND t.user_id = $2`, [id, userId]);
    return toTrip(rows[0]) || null;
  },

  /** Updates title, status and/or plan. Returns null if the trip is not the user's. */
  async update(id, userId, { title, status, plan }) {
    const { rowCount } = await query(
      `UPDATE ${tbl('trips')} SET
         title = COALESCE($3, title),
         status = COALESCE($4, status),
         plan = COALESCE($5::jsonb, plan),
         updated_at = now()
       WHERE id = $1 AND user_id = $2`,
      [id, userId, title ?? null, status ?? null, plan ? JSON.stringify(plan) : null]
    );
    return rowCount ? this.findOwned(id, userId) : null;
  },

  async remove(id, userId) {
    const { rowCount } = await query(`DELETE FROM ${tbl('trips')} WHERE id = $1 AND user_id = $2`, [id, userId]);
    return rowCount > 0;
  },
};

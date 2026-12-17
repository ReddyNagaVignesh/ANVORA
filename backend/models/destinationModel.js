import { query, tbl } from '../config/db.js';

export const CATEGORIES = ['heritage', 'beach', 'mountain', 'spiritual', 'nature', 'adventure', 'city', 'food', 'nightlife'];

const toDestination = (r) =>
  r && {
    id: r.id,
    slug: r.slug,
    name: r.name,
    state: r.state,
    region: r.region,
    categories: r.categories,
    coordinates: { lat: r.lat, lng: r.lng },
    tagline: r.tagline,
    description: r.description,
    bestMonths: r.best_months,
    bestTimeText: r.best_time_text,
    idealDays: r.ideal_days,
    costPerDay: r.cost_per_day,
    rating: r.rating,
    image: r.image,
    attractions: r.attractions,
    foods: r.foods,
    audience: r.audience,
  };

const escapeLike = (s) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

export const destinationModel = {
  /** Search by text (name, state, tagline or attraction), category, region and best month. */
  async list({ q, category, region, month, audience } = {}) {
    const where = [];
    const params = [];
    if (q) {
      params.push(`%${escapeLike(q.trim())}%`);
      const p = `$${params.length}`;
      where.push(`(name ILIKE ${p} OR state ILIKE ${p} OR tagline ILIKE ${p} OR attractions::text ILIKE ${p})`);
    }
    if (category) {
      params.push(category);
      where.push(`$${params.length} = ANY(categories)`);
    }
    if (region) {
      params.push(region);
      where.push(`region = $${params.length}`);
    }
    if (month) {
      params.push(Number(month));
      where.push(`$${params.length} = ANY(best_months)`);
    }
    if (audience) {
      params.push(audience);
      where.push(`audience = $${params.length}`);
    }
    const { rows } = await query(
      `SELECT * FROM ${tbl('destinations')} ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY rating DESC NULLS LAST, name`,
      params
    );
    return rows.map(toDestination);
  },

  async findBySlug(slug) {
    const { rows } = await query(`SELECT * FROM ${tbl('destinations')} WHERE slug = lower($1)`, [slug]);
    return toDestination(rows[0]) || null;
  },

  /** Matches a slug or a name, case-insensitively. */
  async findByNameOrSlug(value) {
    const v = value.trim();
    const { rows } = await query(
      `SELECT * FROM ${tbl('destinations')} WHERE slug = lower($1) OR lower(name) = lower($1) LIMIT 1`,
      [v]
    );
    return toDestination(rows[0]) || null;
  },

  /** Inserts or updates destinations by slug. Returns counts of inserted and updated rows. */
  async upsertMany(list) {
    let inserted = 0;
    let updated = 0;
    for (const d of list) {
      const { rows } = await query(
        `INSERT INTO ${tbl('destinations')}
           (slug, name, state, region, categories, lat, lng, tagline, description, best_months,
            best_time_text, ideal_days, cost_per_day, rating, image, attractions, foods, audience)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name, state = EXCLUDED.state, region = EXCLUDED.region,
           categories = EXCLUDED.categories, lat = EXCLUDED.lat, lng = EXCLUDED.lng,
           tagline = EXCLUDED.tagline, description = EXCLUDED.description,
           best_months = EXCLUDED.best_months, best_time_text = EXCLUDED.best_time_text,
           ideal_days = EXCLUDED.ideal_days, cost_per_day = EXCLUDED.cost_per_day,
           rating = EXCLUDED.rating, image = EXCLUDED.image, attractions = EXCLUDED.attractions,
           foods = EXCLUDED.foods, audience = EXCLUDED.audience, updated_at = now()
         RETURNING (xmax = 0) AS inserted`,
        [
          d.slug, d.name, d.state, d.region, d.categories, d.coordinates.lat, d.coordinates.lng,
          d.tagline, d.description, d.bestMonths, d.bestTimeText, d.idealDays,
          JSON.stringify(d.costPerDay), d.rating, d.image, JSON.stringify(d.attractions), d.foods,
          d.audience || 'both',
        ]
      );
      if (rows[0].inserted) inserted++;
      else updated++;
    }
    return { inserted, updated };
  },
};

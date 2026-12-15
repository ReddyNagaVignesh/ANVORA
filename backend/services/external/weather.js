// Live weather and last year's month-by-month record from Open-Meteo (free, no key).
import { fetchJson, cached } from './cache.js';
import { ApiError } from '../../utils/ApiError.js';

const HALF_HOUR = 30 * 60 * 1000;
const MONTH = 30 * 24 * 3600 * 1000;

// WMO weather codes used by Open-Meteo.
const WMO = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Freezing fog',
  51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 56: 'Freezing drizzle', 57: 'Freezing drizzle',
  61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain',
  71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains', 80: 'Rain showers', 81: 'Rain showers',
  82: 'Violent rain showers', 85: 'Snow showers', 86: 'Heavy snow showers', 95: 'Thunderstorm',
  96: 'Thunderstorm with hail', 99: 'Thunderstorm with heavy hail',
};
export const describeCode = (code) => WMO[code] || 'Unknown';

/** Current conditions and a 7-day forecast. Cached for 30 minutes. */
export async function forecast(destination) {
  const { lat, lng } = destination.coordinates;
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&timezone=Asia%2FKolkata&forecast_days=7` +
    '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,precipitation' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,uv_index_max,sunrise,sunset';
  try {
    const { data, fetchedAt, stale } = await cached(`meteo:forecast:${destination.slug}`, HALF_HOUR, async () => {
      const r = await fetchJson(url);
      const d = r.daily;
      return {
        current: {
          time: r.current.time,
          temperature: r.current.temperature_2m,
          feelsLike: r.current.apparent_temperature,
          humidity: r.current.relative_humidity_2m,
          windKmh: r.current.wind_speed_10m,
          precipitationMm: r.current.precipitation,
          code: r.current.weather_code,
          summary: describeCode(r.current.weather_code),
        },
        daily: d.time.map((date, i) => ({
          date,
          code: d.weather_code[i],
          summary: describeCode(d.weather_code[i]),
          max: d.temperature_2m_max[i],
          min: d.temperature_2m_min[i],
          rainMm: d.precipitation_sum[i],
          rainChance: d.precipitation_probability_max[i],
          uv: d.uv_index_max[i],
          sunrise: d.sunrise[i]?.slice(11),
          sunset: d.sunset[i]?.slice(11),
        })),
        elevation: r.elevation,
      };
    });
    return { ...data, fetchedAt, stale };
  } catch (err) {
    console.warn(`[weather] forecast for ${destination.slug} failed:`, err.message);
    throw new ApiError(502, 'The weather service is not responding right now. Please try again shortly.');
  }
}

/** Monthly averages from the last full calendar year of recorded weather. Cached for a month. */
export async function lastYearByMonth(destination) {
  const { lat, lng } = destination.coordinates;
  const year = new Date().getFullYear() - 1;
  const url =
    `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lng}` +
    `&start_date=${year}-01-01&end_date=${year}-12-31&timezone=Asia%2FKolkata` +
    '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum';
  try {
    const { data } = await cached(`meteo:year:${year}:${destination.slug}`, MONTH, async () => {
      const r = await fetchJson(url, { timeoutMs: 45_000 });
      const months = Array.from({ length: 12 }, (_, m) => ({ month: m + 1, highs: [], lows: [], rain: 0, rainyDays: 0 }));
      r.daily.time.forEach((date, i) => {
        const m = months[Number(date.slice(5, 7)) - 1];
        if (r.daily.temperature_2m_max[i] != null) m.highs.push(r.daily.temperature_2m_max[i]);
        if (r.daily.temperature_2m_min[i] != null) m.lows.push(r.daily.temperature_2m_min[i]);
        const p = r.daily.precipitation_sum[i] || 0;
        m.rain += p;
        if (p >= 1) m.rainyDays += 1;
      });
      const avg = (a) => (a.length ? Math.round((a.reduce((s, v) => s + v, 0) / a.length) * 10) / 10 : null);
      return {
        year,
        months: months.map((m) => ({
          month: m.month,
          avgHigh: avg(m.highs),
          avgLow: avg(m.lows),
          rainMm: Math.round(m.rain),
          rainyDays: m.rainyDays,
        })),
      };
    });
    return data;
  } catch (err) {
    console.warn(`[weather] archive for ${destination.slug} failed:`, err.message);
    return null; // the forecast is still useful without the yearly record
  }
}

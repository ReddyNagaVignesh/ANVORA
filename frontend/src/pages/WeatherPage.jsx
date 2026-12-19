import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sun, CloudSun, Cloud, CloudFog, CloudDrizzle, CloudRain, CloudSnow, CloudLightning, Droplets, Wind, Sunrise, Sunset } from 'lucide-react';
import { PageHeader, Alert, Spinner } from '../components/ui.jsx';
import { DestinationSelect, useDestinationParam } from '../components/guide.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

function WeatherIcon({ code, className = 'size-6' }) {
  const Icon =
    code === 0 ? Sun : code <= 2 ? CloudSun : code === 3 ? Cloud : code <= 48 ? CloudFog : code <= 57 ? CloudDrizzle
      : code <= 67 || (code >= 80 && code <= 82) ? CloudRain : code <= 77 || code === 85 || code === 86 ? CloudSnow : CloudLightning;
  return <Icon className={className} aria-hidden="true" />;
}

/** Plain-language advice from the live numbers. */
function advice(current, daily) {
  const notes = [];
  const rainyDays = daily.filter((d) => d.rainChance >= 60).length;
  if (rainyDays >= 3) notes.push(`Rain is likely on ${rainyDays} of the next 7 days. Pack an umbrella and plan indoor backups.`);
  if (daily.some((d) => d.max >= 38)) notes.push('Very hot afternoons ahead. Sightsee early and late, and rest indoors around midday.');
  if (daily.some((d) => d.min <= 5)) notes.push('Nights drop close to freezing. Bring proper warm layers.');
  if (daily.some((d) => d.uv >= 8)) notes.push('UV is very high. Sunscreen, a hat and sunglasses are worth it.');
  if (current.humidity >= 80 && current.temperature >= 28) notes.push('Hot and humid right now. Drink more water than you think you need.');
  if (!notes.length) notes.push('No weather worries this week. Good conditions for being out and about.');
  return notes;
}

export default function WeatherPage() {
  const { slug, setSlug, destination, destinations } = useDestinationParam('jaipur');
  useDocumentTitle(destination ? `Best time to visit ${destination.name}: weather` : 'Weather and best time');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const ctrl = new AbortController();
    setData(null);
    setError('');
    api.guide.weather(slug, ctrl.signal).then(setData).catch((e) => e.name !== 'AbortError' && setError(e.message));
    return () => ctrl.abort();
  }, [slug]);

  const best = new Set(destination?.bestMonths || []);
  const thisMonth = new Date().getMonth() + 1;
  const months = data?.lastYear?.months || [];
  const maxRain = Math.max(1, ...months.map((m) => m.rainMm));
  const tMin = Math.min(...months.map((m) => m.avgLow ?? 99));
  const tMax = Math.max(...months.map((m) => m.avgHigh ?? -99));

  return (
    <>
      <PageHeader eyebrow="Weather and best time" title={`Weather${destination ? ` in ${destination.name}` : ''}`} subtitle="Live conditions and the week ahead, plus what every month was actually like last year, so you can pick your dates.">
        <div className="mt-6"><DestinationSelect value={slug} onChange={setSlug} destinations={destinations} /></div>
      </PageHeader>

      <div className="container-page py-10">
        {error && <Alert type="error">{error}</Alert>}
        {!data && !error && <div className="grid min-h-64 place-items-center"><Spinner className="size-7 text-marigold-500" /></div>}

        {data && (
          <>
            {/* Right now */}
            <section className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
              <div className="card p-6" data-reveal>
                <p className="eyebrow">Right now</p>
                <div className="mt-2 flex items-center gap-4">
                  <WeatherIcon code={data.current.code} className="size-14 text-marigold-500" />
                  <p className="font-display text-7xl leading-none text-ink-900 dark:text-white">{Math.round(data.current.temperature)}°</p>
                </div>
                <p className="mt-2 text-lg text-ink-700 dark:text-ink-200">{data.current.summary}, feels like {Math.round(data.current.feelsLike)}°C</p>
                <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-sand-300 pt-4 text-sm dark:border-ink-700">
                  <div><dt className="flex items-center gap-1 text-ink-500"><Droplets className="size-3.5" />Humidity</dt><dd className="font-mono">{data.current.humidity}%</dd></div>
                  <div><dt className="flex items-center gap-1 text-ink-500"><Wind className="size-3.5" />Wind</dt><dd className="font-mono">{Math.round(data.current.windKmh)} km/h</dd></div>
                  <div><dt className="text-ink-500">Altitude</dt><dd className="font-mono">{Math.round(data.elevation)} m</dd></div>
                </dl>
                <p className="mt-3 flex gap-4 text-sm text-ink-500">
                  <span className="flex items-center gap-1"><Sunrise className="size-4" />{data.daily[0].sunrise}</span>
                  <span className="flex items-center gap-1"><Sunset className="size-4" />{data.daily[0].sunset}</span>
                </p>
              </div>
              <div data-reveal data-delay="120">
                <h2 className="text-2xl text-ink-900 dark:text-white">This week</h2>
                <ul className="mt-3 space-y-2">
                  {advice(data.current, data.daily).map((n) => (
                    <li key={n} className="border-l-2 border-marigold-500 pl-3 text-ink-700 dark:text-ink-200">{n}</li>
                  ))}
                </ul>
                <ol className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {data.daily.map((d, i) => (
                    <li key={d.date} className="border border-sand-300 bg-[#fffdf8] p-2 text-center dark:border-ink-700 dark:bg-ink-900" data-reveal data-delay={i * 60}>
                      <p className="text-xs text-ink-500">{i === 0 ? 'Today' : DAY.format(new Date(d.date)).split(',')[0]}</p>
                      <WeatherIcon code={d.code} className="mx-auto my-1.5 size-6 text-ink-700 dark:text-ink-200" />
                      <p className="font-mono text-sm text-ink-900 dark:text-white">{Math.round(d.max)}°</p>
                      <p className="font-mono text-xs text-ink-400">{Math.round(d.min)}°</p>
                      <p className="mt-1 font-mono text-[11px] text-lagoon-600 dark:text-lagoon-300">{d.rainChance ?? 0}%</p>
                    </li>
                  ))}
                </ol>
                <p className="mt-2 text-xs text-ink-400">Top: high and low in °C. Bottom: chance of rain.</p>
              </div>
            </section>

            {/* Month by month */}
            <section className="mt-16">
              <div className="h-px bg-ink-900/80 dark:bg-ink-300/60" data-reveal="rule" />
              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="text-3xl text-ink-900 dark:text-white">Month by month <span className="accent-italic text-xl">{data.lastYear ? `as recorded in ${data.lastYear.year}` : ''}</span></h2>
                <p className="text-sm text-ink-500"><span className="mr-1 inline-block size-3 bg-marigold-500 align-middle" /> our recommended months</p>
              </div>
              <p className="mt-2 max-w-2xl text-ink-600 dark:text-ink-300">{destination?.bestTimeText}</p>

              {months.length ? (
                <div className="mt-6 grid grid-cols-12 gap-1 sm:gap-2" role="table" aria-label="Monthly weather last year">
                  {months.map((m) => {
                    const span = tMax - tMin || 1;
                    return (
                      <div key={m.month} role="row" className={`flex flex-col items-center border-t-4 pt-2 ${best.has(m.month) ? 'border-marigold-500' : 'border-sand-300 dark:border-ink-700'} ${m.month === thisMonth ? 'bg-sand-100 dark:bg-ink-800/60' : ''}`}>
                        <span role="cell" className={`text-xs sm:text-sm ${m.month === thisMonth ? 'font-semibold text-ink-900 dark:text-white' : 'text-ink-500'}`}>{MONTHS[m.month - 1]}</span>
                        {/* Temperature range bar */}
                        <div className="relative mt-2 h-28 w-2 rounded-full bg-sand-200 dark:bg-ink-800" aria-hidden="true">
                          <span className="absolute inset-x-0 rounded-full bg-gradient-to-t from-lagoon-400 to-marigold-500" style={{ bottom: `${((m.avgLow - tMin) / span) * 100}%`, top: `${100 - ((m.avgHigh - tMin) / span) * 100}%` }} />
                        </div>
                        <span role="cell" className="mt-1 font-mono text-[11px] text-ink-900 sm:text-xs dark:text-white">{Math.round(m.avgHigh)}°</span>
                        <span role="cell" className="font-mono text-[11px] text-ink-400 sm:text-xs">{Math.round(m.avgLow)}°</span>
                        {/* Rain bar */}
                        <div className="mt-2 flex h-16 w-full items-end justify-center" aria-hidden="true">
                          <span className="w-3/5 bg-lagoon-500/70 sm:w-1/2" style={{ height: `${(m.rainMm / maxRain) * 100}%` }} />
                        </div>
                        <span role="cell" className="mt-1 font-mono text-[10px] text-lagoon-700 sm:text-xs dark:text-lagoon-300">{m.rainMm}mm</span>
                        <span role="cell" className="font-mono text-[10px] text-ink-400 sm:text-[11px]">{m.rainyDays}d</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-6 text-ink-500">Last year’s record isn’t available right now.</p>
              )}
              <p className="mt-3 text-xs text-ink-400">Average daily high and low, total rainfall, and days with at least 1 mm of rain. {data.attribution}.</p>
              <Link to={`/plan?destination=${slug}`} className="btn-primary nudge mt-8">Plan a trip to {destination?.name} <span className="arrow">→</span></Link>
            </section>
          </>
        )}
      </div>
    </>
  );
}

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Minus, Plus, ArrowUpDown, TrainFront, Bus, Bike, Car, Plane, ExternalLink, CheckCircle2, AlertTriangle, MapPin, Flag, LocateFixed, Search } from 'lucide-react';
import { PageHeader, Alert, Spinner } from '../components/ui.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';
import { formatINR } from '../config/modules.js';

// State bus corporations' own booking sites, for a journey that starts in that state.
const STATE_BUS_SITES = {
  'Andhra Pradesh': ['APSRTC', 'https://www.apsrtconline.in/'],
  Karnataka: ['KSRTC', 'https://www.ksrtc.in/'],
  Kerala: ['Kerala RTC', 'https://www.keralartc.com/'],
  'Tamil Nadu': ['TNSTC', 'https://www.tnstc.in/'],
  Maharashtra: ['MSRTC', 'https://msrtc.maharashtra.gov.in/'],
  Gujarat: ['GSRTC', 'https://www.gsrtc.in/'],
  'Himachal Pradesh': ['HRTC', 'https://www.hrtchp.com/'],
};
const RIDE_APPS = [
  ['Rapido', 'https://www.rapido.bike/'],
  ['Uber', 'https://www.uber.com/in/en/'],
  ['Ola', 'https://www.olacabs.com/'],
];

const STATUS = {
  within: ['positive', 'Fits your budget'],
  tight: ['attention', 'Just about fits'],
  over: ['negative', 'Over your budget'],
};
const TONE = {
  positive: 'border-emerald-600 text-emerald-700 dark:border-emerald-400 dark:text-emerald-300',
  attention: 'border-marigold-600 text-marigold-700 dark:border-marigold-300 dark:text-marigold-200',
  negative: 'border-red-600 text-red-700 dark:border-red-400 dark:text-red-300',
};

const money = (r) => (r.low === r.high ? formatINR(r.low) : `${formatINR(r.low)}–${formatINR(r.high)}`);
function hours(h) {
  const total = Math.round(h * 4) / 4;
  const hrs = Math.floor(total);
  const mins = Math.round((total - hrs) * 60);
  if (!hrs) return `${mins} min`;
  return mins ? `${hrs} h ${mins} min` : `${hrs} h`;
}

function Stepper({ label, value, onChange, min, max, suffix }) {
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center border border-sand-300 dark:border-ink-600">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} className="grid size-11 place-items-center hover:bg-sand-100 dark:hover:bg-ink-800" aria-label={`Fewer ${label.toLowerCase()}`}><Minus className="size-4" /></button>
        <span className="flex-1 text-center font-mono text-lg">{value}<span className="ml-1 text-xs text-ink-400">{suffix}</span></span>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} className="grid size-11 place-items-center hover:bg-sand-100 dark:hover:bg-ink-800" aria-label={`More ${label.toLowerCase()}`}><Plus className="size-4" /></button>
      </div>
    </div>
  );
}

const simple = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '');

/** Best matches for typed text: names that start with it first, then bigger places, then the rest. */
function searchPlaces(places, text, limit = 8) {
  const q = simple(text).trim();
  if (!q) return [];
  const scored = [];
  for (const p of places) {
    const name = simple(p.name);
    let score = -1;
    if (name === q) score = 300;
    else if (name.startsWith(q)) score = 200;
    else if (name.split(' ').some((w) => w.startsWith(q))) score = 150;
    else if (q.length >= 3 && name.includes(q)) score = 100;
    else if (q.length >= 3 && simple(p.state).startsWith(q)) score = 20;
    if (score >= 0) scored.push([score + p.rank * 10, p]);
  }
  return scored.sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name)).slice(0, limit).map(([, p]) => p);
}

/** Type-to-search box over every town in India. */
function PlaceSearch({ label, value, onChange, places, byId, action }) {
  const id = useId();
  const chosen = byId.get(value);
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef(null);
  const matches = useMemo(() => searchPlaces(places, text), [places, text]);
  const shown = chosen ? `${chosen.name}, ${chosen.state}` : '';

  useEffect(() => {
    const close = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const pick = (p) => {
    onChange(p.id);
    setText('');
    setOpen(false);
  };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, matches.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && open && matches[active]) { e.preventDefault(); pick(matches[active]); }
    else if (e.key === 'Escape') { setOpen(false); setText(''); }
  };

  return (
    <div ref={boxRef} className="relative">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="label">{label}</label>
        {action}
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open && matches.length > 0}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          autoComplete="off"
          value={open || text ? text : shown}
          placeholder={places.length ? 'Type a town or city' : 'Loading places…'}
          onFocus={() => { setOpen(true); setText(''); setActive(0); }}
          onChange={(e) => { setText(e.target.value); setOpen(true); setActive(0); }}
          onKeyDown={onKey}
          className="input pl-9 font-display text-lg"
        />
      </div>
      {open && text.trim() && (
        <ul id={`${id}-list`} role="listbox" className="absolute z-20 mt-1 max-h-80 w-full overflow-y-auto border border-sand-300 bg-[#fffdf8] shadow-lift dark:border-ink-700 dark:bg-ink-900">
          {matches.length ? matches.map((p, i) => (
            <li
              key={p.id}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); pick(p); }}
              onMouseEnter={() => setActive(i)}
              className={`cursor-pointer px-3 py-2 text-sm ${i === active ? 'bg-sand-100 dark:bg-ink-800' : ''}`}
            >
              <span className="text-ink-900 dark:text-white">{p.name}</span>
              <span className="text-ink-500">, {p.state}</span>
              {p.guide ? <span className="accent-italic ml-2 text-xs">in our guide</span> : null}
            </li>
          )) : (
            <li className="px-3 py-2 text-sm text-ink-500">No town by that name. Try another spelling, or the nearest bigger town.</li>
          )}
        </ul>
      )}
    </div>
  );
}

function OutLink({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="btn-outline inline-flex items-center gap-1.5 text-sm">
      {children} <ExternalLink className="size-3.5" aria-hidden="true" />
    </a>
  );
}

function FareSection({ icon: Icon, title, meta, children, actions }) {
  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-ink-900 pb-2 dark:border-ink-300">
        <h3 className="flex items-center gap-2 text-2xl text-ink-900 dark:text-white"><Icon className="size-5 text-marigold-600 dark:text-marigold-300" aria-hidden="true" />{title}</h3>
        {meta && <p className="text-sm text-ink-500">{meta}</p>}
      </div>
      {children}
      {actions && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
    </section>
  );
}

function FareTable({ head, rows }) {
  return (
    <div className="overflow-x-auto">
      <table className="mt-2 w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-ink-500">
            {head.map((h, i) => <th key={h} className={`py-2 font-normal ${i ? 'text-right' : ''}`}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-sand-300 align-top dark:border-ink-800">
              <td className="py-3 pr-3">
                <span className="text-ink-900 dark:text-white">{r.name}</span>
                {r.note && <span className="block text-xs text-ink-500">{r.note}</span>}
              </td>
              {r.cells.map((c, i) => <td key={i} className="py-3 pl-2 text-right font-mono sm:whitespace-nowrap">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function BookingCounterPage() {
  useDocumentTitle('Booking counter');
  const [params, setParams] = useSearchParams();
  const [places, setPlaces] = useState([]);
  const [locating, setLocating] = useState('');
  const [from, setFrom] = useState(params.get('from') || 'guntur');
  const [to, setTo] = useState(params.get('to') || 'hyderabad');
  const [travellers, setTravellers] = useState(2);
  const [returnTrip, setReturnTrip] = useState(false);
  const [days, setDays] = useState(0);
  const [budget, setBudget] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.journey
      .places()
      .then((d) => setPlaces(d.places.map((row) => Object.fromEntries(d.fields.map((f, i) => [f, row[i]])))))
      .catch((e) => setError(e.message));
  }, []);

  // Keep the chosen places in the address, so a journey can be shared or bookmarked.
  useEffect(() => {
    setParams({ from, to }, { replace: true });
  }, [from, to, setParams]);

  // Recalculate shortly after any input changes.
  useEffect(() => {
    if (from === to) {
      setResult(null);
      setError('Choose two different places.');
      return undefined;
    }
    const id = setTimeout(() => {
      setLoading(true);
      api.journey
        .estimate({ from, to, travellers, returnTrip, days, budget: Number(budget) || undefined })
        .then((d) => {
          setResult(d);
          setError('');
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(id);
  }, [from, to, travellers, returnTrip, days, budget]);

  const byId = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);

  // Start from the town nearest to you. Your position is only used here in the browser.
  const fromMyLocation = () => {
    if (!navigator.geolocation || !window.isSecureContext) {
      setLocating('This browser can’t share your location.');
      return;
    }
    setLocating('Finding you…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        let best = null;
        for (const p of places) {
          const d = (p.lat - coords.latitude) ** 2 + ((p.lng - coords.longitude) * Math.cos((coords.latitude * Math.PI) / 180)) ** 2;
          if (!best || d < best.d) best = { p, d };
        }
        if (best) setFrom(best.p.id);
        setLocating('');
      },
      (err) => setLocating(err.code === 1 ? 'Location is turned off for this site. Allow it in your browser’s settings, or type your town.' : 'Couldn’t find your location just now. Please type your town.'),
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 300_000 }
    );
  };

  const legsNote = returnTrip ? 'there and back' : 'one way';
  const busSite = result ? STATE_BUS_SITES[result.from.state] : null;
  const groupLabel = `${travellers} ${travellers > 1 ? 'people' : 'person'}`;
  const sourceList = useMemo(() => {
    const seen = new Set();
    return (result?.sources || []).filter((s) => (seen.has(s.url) ? false : seen.add(s.url)));
  }, [result]);

  return (
    <>
      <PageHeader
        eyebrow="Booking counter"
        title="How do I get there, and what will it cost?"
        subtitle="Pick where you start and where you’re going. You’ll see train, bus, cab and bike taxi fares side by side, a budget plan and a step-by-step journey, with links to book on the official sites."
      />

      <div className="container-page grid gap-10 py-10 lg:grid-cols-[340px_1fr]">
        <div className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          {places.length ? (
            <>
              <PlaceSearch
                label="From"
                value={from}
                onChange={setFrom}
                places={places}
                byId={byId}
                action={(
                  <button type="button" onClick={fromMyLocation} className="inline-flex items-center gap-1 text-xs text-marigold-600 hover:underline dark:text-marigold-300">
                    <LocateFixed className="size-3.5" aria-hidden="true" /> Use my location
                  </button>
                )}
              />
              {locating && <p className="-mt-3 text-xs text-ink-500" role="status">{locating}</p>}
              <button
                type="button"
                onClick={() => { setFrom(to); setTo(from); }}
                className="btn-ghost -my-2 inline-flex items-center gap-1.5 text-sm"
              >
                <ArrowUpDown className="size-4" aria-hidden="true" /> Swap
              </button>
              <PlaceSearch label="To" value={to} onChange={setTo} places={places} byId={byId} />
            </>
          ) : (
            !error && <div className="grid h-40 place-items-center"><Spinner className="size-6 text-marigold-500" /></div>
          )}
          <p className="text-xs text-ink-400">Covers {places.length ? `${places.length.toLocaleString('en-IN')} towns and cities` : 'towns and cities'} across India. For a village, pick the nearest town.</p>

          <fieldset>
            <legend className="label">Trip</legend>
            <div className="grid grid-cols-2 border border-sand-300 dark:border-ink-600">
              {[[false, 'One way'], [true, 'Return']].map(([v, l]) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={returnTrip === v}
                  onClick={() => setReturnTrip(v)}
                  className={`py-2.5 text-sm transition-colors ${returnTrip === v ? 'bg-ink-900 text-sand-50 dark:bg-sand-100 dark:text-ink-950' : 'hover:bg-sand-100 dark:hover:bg-ink-800'}`}
                >
                  {l}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-2 gap-4">
            <Stepper label="Travellers" value={travellers} onChange={setTravellers} min={1} max={20} />
            <Stepper label="Days there" value={days} onChange={setDays} min={0} max={30} />
          </div>
          <p className="-mt-3 text-xs text-ink-400">Add days to include stay, food and sightseeing in the budget. Leave at 0 for travel only.</p>

          <label className="block">
            <span className="label">Your budget for the whole group (optional)</span>
            <input type="number" inputMode="numeric" min="0" step="500" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="e.g. 10000" className="input font-mono" />
          </label>
        </div>

        <div className="min-w-0">
          {error && <Alert type="error" className="mb-6">{error}</Alert>}
          {!result ? (
            !error && <div className="grid min-h-64 place-items-center"><Spinner className="size-7 text-marigold-500" /></div>
          ) : (
            <div className={`transition-opacity ${loading ? 'opacity-60' : ''}`}>
              <div className="border-b border-ink-900 pb-4 dark:border-ink-300">
                <p className="eyebrow">{groupLabel}, {legsNote}</p>
                <p className="font-display text-4xl text-ink-900 sm:text-5xl dark:text-white">
                  {result.from.name} <span className="text-marigold-600 dark:text-marigold-300">→</span> {result.to.name}
                </p>
                <p className="mt-2 text-sm text-ink-500">
                  About {result.distance.roadKm} km by road{result.trains ? ` and ${result.distance.railKm} km by rail` : ''}. Distances are worked out from the map, so allow for the actual route.
                </p>
              </div>

              {result.island && result.tips.map((t) => <Alert key={t} type="info" className="mt-6">{t}</Alert>)}

              {/* Budget plans */}
              {result.plans.length > 0 && (
                <section className="mt-8">
                  <h2 className="text-3xl text-ink-900 dark:text-white">Your budget plan</h2>
                  <p className="mt-1 text-sm text-ink-500">
                    Totals for {groupLabel}, {legsNote}, including an auto to and from the station or bus stand.
                    {result.stay ? ` Also includes ${result.stay.days} day${result.stay.days > 1 ? 's' : ''} of stay, food and sightseeing in ${result.to.name}${result.stay.guideDestination ? '' : ' at average Indian prices'}.` : ''}
                  </p>
                  <div className={`mt-5 grid gap-4 sm:grid-cols-2 ${result.plans.length > 3 ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`}>
                    {result.plans.map((p) => {
                      const st = p.status !== 'unknown' ? STATUS[p.status] : null;
                      return (
                        <div key={p.key} className="flex flex-col border border-sand-300 bg-[#fffdf8] p-5 dark:border-ink-700 dark:bg-ink-900">
                          <p className="eyebrow">{p.title}</p>
                          <p className="mt-1 font-medium text-ink-900 dark:text-white">{p.label}</p>
                          <p className="text-xs text-ink-500">{p.blurb} About {hours(p.hours)} each way.</p>
                          <p className="mt-4 font-display text-3xl text-ink-900 dark:text-white">{money(p.total)}</p>
                          <p className="text-xs text-ink-500">{money(p.perPerson)} per person</p>
                          {p.stay > 0 && (
                            <p className="mt-2 text-xs text-ink-500">Travel {money(p.travel)} + {p.stayStyle} stay and food {formatINR(p.stay)}</p>
                          )}
                          {st && (
                            <p className={`mt-4 inline-flex w-fit items-center gap-1.5 rounded-sm border px-2 py-0.5 text-xs ${TONE[st[0]]}`}>
                              {p.status === 'over' ? <AlertTriangle className="size-3.5" aria-hidden="true" /> : <CheckCircle2 className="size-3.5" aria-hidden="true" />}
                              {st[1]}
                            </p>
                          )}
                          {p.left && p.status !== 'over' && (
                            <p className="mt-1 text-xs text-ink-500">About {formatINR(Math.max(0, p.left.low))} or more left over</p>
                          )}
                          {p.left && p.status === 'over' && (
                            <p className="mt-1 text-xs text-ink-500">About {formatINR(-p.left.high)} more than your budget</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Journey plan */}
              {result.journeySteps.length > 0 && (
                <section className="mt-10">
                  <h2 className="text-3xl text-ink-900 dark:text-white">Your journey, step by step</h2>
                  <ol className="mt-4 space-y-0">
                    {result.journeySteps.map((s, i) => (
                      <li key={s.title} className="relative flex gap-4 pb-6 last:pb-0">
                        {i < result.journeySteps.length - 1 && <span className="absolute top-8 left-[15px] h-[calc(100%-2rem)] w-px bg-sand-300 dark:bg-ink-700" aria-hidden="true" />}
                        <span className="grid size-8 shrink-0 place-items-center rounded-full border border-ink-900 bg-[#fffdf8] text-ink-900 dark:border-sand-100 dark:bg-ink-900 dark:text-white">
                          {i === 0 ? <MapPin className="size-4" aria-hidden="true" /> : i === result.journeySteps.length - 1 ? <Flag className="size-4" aria-hidden="true" /> : <span className="font-mono text-xs">{i + 1}</span>}
                        </span>
                        <div>
                          <p className="font-medium text-ink-900 dark:text-white">{s.title}</p>
                          <p className="text-sm text-ink-600 dark:text-ink-300">{s.detail}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {/* Trains */}
              {result.trains && (
                <FareSection
                  icon={TrainFront}
                  title="Trains"
                  meta={`About ${result.trains.km} km, roughly ${hours(result.trains.hours)}`}
                  actions={<OutLink href={result.trains.bookUrl}>Check trains and book on IRCTC</OutLink>}
                >
                  <FareTable
                    head={['Class', 'Per person', `${groupLabel}, ${legsNote}`]}
                    rows={result.trains.classes.map((c) => ({ key: c.code, name: `${c.name} (${c.code})`, note: c.note, cells: [money(c.perPerson), money(c.total)] }))}
                  />
                  <p className="mt-2 text-xs text-ink-400">Lower figure: ordinary express. Higher figure: superfast trains. Fares follow the official Mail/Express fare table; the exact fare depends on the train and the route, and IRCTC adds a small booking fee.</p>
                  {result.trains.lastStretchByRoad.length > 0 && (
                    <Alert type="info" className="mt-3">{result.trains.lastStretchByRoad.join(' and ')} {result.trains.lastStretchByRoad.length > 1 ? 'have' : 'has'} no railway station, so the last stretch is by bus or cab.</Alert>
                  )}
                </FareSection>
              )}

              {/* Flights */}
              {result.flights && (
                <FareSection
                  icon={Plane}
                  title="Flights"
                  meta={`${result.flights.from.name} (${result.flights.from.code}) to ${result.flights.to.name} (${result.flights.to.code}), about ${hours(result.flights.flyHours)} in the air`}
                  actions={result.flights.airlines.map(([n, u]) => <OutLink key={n} href={u}>{n}</OutLink>)}
                >
                  <FareTable
                    head={['', 'Per person', `${groupLabel}, ${legsNote}`]}
                    rows={[
                      { key: 'ticket', name: 'Economy ticket', note: 'Taxes included. Lower figure: booked a few weeks ahead. Higher figure: busy dates or booked late.', cells: [money(result.flights.perPerson), money(result.flights.tickets)] },
                      {
                        key: 'cab',
                        name: 'Cab to and from the airports',
                        note: `About ${result.flights.from.roadKm} km to ${result.flights.from.code} and ${result.flights.to.roadKm} km from ${result.flights.to.code}${result.flights.cars > 1 ? `, ${result.flights.cars} cars` : ''}.`,
                        cells: ['', money(result.flights.transfers)],
                      },
                      { key: 'total', name: 'Flight total', note: `About ${hours(result.flights.hours)} door to door, including check-in.`, cells: ['', money(result.flights.total)] },
                    ]}
                  />
                  <p className="mt-2 text-xs text-ink-400">
                    Airlines change prices all the time, so these come from published fares on similar routes, not a live search.
                    {result.flights.direct ? '' : ' Between two smaller airports you may need to change flights at a big city, which costs more and takes longer.'} Last-minute and festival fares can be much higher.
                  </p>
                </FareSection>
              )}

              {/* Buses */}
              {result.buses && (
                <FareSection
                  icon={Bus}
                  title="Buses"
                  meta={`About ${result.buses.km} km, roughly ${hours(result.buses.hours)}`}
                  actions={
                    <>
                      {busSite && <OutLink href={busSite[1]}>Book {busSite[0]} buses</OutLink>}
                      <OutLink href={result.buses.bookUrl}>Compare buses on redBus</OutLink>
                    </>
                  }
                >
                  <FareTable
                    head={['Bus', 'Per person', `${groupLabel}, ${legsNote}`]}
                    rows={result.buses.types.map((t) => ({ key: t.code, name: t.name, note: t.operators, cells: [money(t.perPerson), money(t.total)] }))}
                  />
                  <p className="mt-2 text-xs text-ink-400">Ranges from published state bus fares and live route prices. Private bus prices change with the day and demand.</p>
                </FareSection>
              )}

              {/* City rides */}
              {result.cityRides && result.cityRides.rides.length > 0 && (
                <FareSection
                  icon={Bike}
                  title="Rapido, Uber and Ola rides"
                  meta={`About ${result.cityRides.km} km, roughly ${hours(result.cityRides.hours)}`}
                  actions={RIDE_APPS.map(([n, u]) => <OutLink key={n} href={u}>{n}</OutLink>)}
                >
                  <FareTable
                    head={['Ride', 'One ride', `${groupLabel}, ${legsNote}`]}
                    rows={result.cityRides.rides.map((r) => ({
                      key: r.code,
                      name: r.name,
                      note: `${r.apps}${r.vehicles > 1 ? `. You need ${r.vehicles} for your group.` : ''}`,
                      cells: [money(r.perVehicle), money(r.total)],
                    }))}
                  />
                  <p className="mt-2 text-xs text-ink-400">Lower figure: the usual fare from government-set rates. Higher figure: busy times, when apps may charge up to twice as much. The app shows the exact price before you book.</p>
                </FareSection>
              )}

              {/* Outstation cabs */}
              {result.outstation && (
                <FareSection
                  icon={Car}
                  title="Outstation cabs"
                  meta={`About ${result.outstation.km} km, roughly ${hours(result.outstation.hours)}`}
                  actions={RIDE_APPS.slice(1).map(([n, u]) => <OutLink key={n} href={u}>{n} Intercity</OutLink>)}
                >
                  <FareTable
                    head={['Car', 'Per car', `${groupLabel}, ${legsNote}`]}
                    rows={result.outstation.cabs.map((c) => ({
                      key: c.code,
                      name: c.name,
                      note: `Seats ${c.seats}${c.vehicles > 1 ? `. You need ${c.vehicles} cars.` : ''}${returnTrip ? ` Billed for about ${c.billedKm} km.` : ''}`,
                      cells: [money(c.perVehicle), money(c.total)],
                    }))}
                  />
                  <p className="mt-2 text-xs text-ink-400">Includes the driver’s daily allowance on long drives and a rough allowance for highway tolls. State entry tax and parking are extra.</p>
                </FareSection>
              )}

              {/* Tips */}
              {!result.island && result.tips.length > 0 && (
                <section className="mt-10">
                  <h2 className="text-2xl text-ink-900 dark:text-white">Good to know</h2>
                  <ul className="mt-3 space-y-1.5 text-sm text-ink-600 dark:text-ink-300">
                    {result.tips.map((t) => <li key={t}>— {t}</li>)}
                  </ul>
                </section>
              )}

              {result.to.guide && (
                <Link to={`/budget?destination=${result.to.id}`} className="btn-primary nudge mt-10">Plan your days in {result.to.name} <span className="arrow">→</span></Link>
              )}

              {/* Sources */}
              {sourceList.length > 0 && (
                <section className="mt-12 border-t border-sand-300 pt-6 dark:border-ink-800">
                  <h2 className="text-xl text-ink-900 dark:text-white">How these fares are worked out</h2>
                  <p className="mt-2 text-sm text-ink-500">
                    IRCTC, bus companies and ride apps don’t share live prices with other websites, so these are estimates from the official fare tables and government-set rates below. They are not live quotes. The price on the booking site is the one you pay.
                  </p>
                  <p className="mt-2 text-xs text-ink-500">Town names and positions: <a href="https://www.geonames.org/" target="_blank" rel="noreferrer" className="link-draw text-marigold-600 dark:text-marigold-300">GeoNames</a> (CC BY 4.0).</p>
                  <ul className="mt-3 space-y-1.5 text-xs text-ink-500">
                    {sourceList.map((s) => (
                      <li key={s.url}>— <a href={s.url} target="_blank" rel="noreferrer" className="link-draw text-marigold-600 dark:text-marigold-300">{s.label}</a></li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import { PageHeader, Alert, Spinner } from '../components/ui.jsx';
import { DestinationSelect, useDestinationParam } from '../components/guide.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';
import { formatINR } from '../config/modules.js';

const STYLES = [
  { key: 'budget', label: 'Budget', note: 'Guesthouses, buses and trains, local eateries' },
  { key: 'standard', label: 'Standard', note: 'Mid-range hotels, cabs, sit-down restaurants' },
  { key: 'luxury', label: 'Luxury', note: 'Heritage and five-star stays, private cars, fine dining' },
];
const PARTS = [
  ['accommodation', 'Stay', '#2b3d63'],
  ['transport', 'Transport', '#bf5636'],
  ['food', 'Food', '#a1442a'],
  ['sightseeing', 'Tickets and activities', '#4a6394'],
  ['shopping', 'Shopping', '#c6b998'],
  ['miscellaneous', 'Miscellaneous', '#7f786d'],
];
const STATUS = {
  within: ['success', 'Fits your budget with room to spare.'],
  tight: ['warning', 'Just about fits. Keep a buffer for surprises.'],
  over: ['error', 'Over your budget. Try fewer days, a cheaper style or fewer paid activities.'],
};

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

export default function BudgetPage() {
  useDocumentTitle('Budget planner');
  const { slug, setSlug, destinations } = useDestinationParam('goa');
  const [days, setDays] = useState(4);
  const [travellers, setTravellers] = useState(2);
  const [budget, setBudget] = useState('');
  const [style, setStyle] = useState('standard');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Recalculate shortly after any input changes.
  useEffect(() => {
    const id = setTimeout(() => {
      setLoading(true);
      api
        .budget({ destination: slug, days, travellers, budget: Number(budget) || undefined })
        .then((d) => {
          setResult(d);
          setError('');
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(id);
  }, [slug, days, travellers, budget]);

  const est = result?.styles[style];
  const b = est?.breakdown;
  const status = budget && est ? STATUS[est.budgetStatus] : null;

  return (
    <>
      <PageHeader eyebrow="Budget" title="What will it cost?" subtitle="Change anything on the left and the numbers update. All three travel styles are worked out so you can compare." />

      <div className="container-page grid gap-10 py-10 lg:grid-cols-[340px_1fr]">
        <div className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <DestinationSelect value={slug} onChange={setSlug} destinations={destinations} />
          <div className="grid grid-cols-2 gap-4">
            <Stepper label="Days" value={days} onChange={setDays} min={1} max={30} />
            <Stepper label="Travellers" value={travellers} onChange={setTravellers} min={1} max={20} />
          </div>
          <label className="block">
            <span className="label">Your budget for the whole group (optional)</span>
            <input type="number" inputMode="numeric" min="0" step="1000" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="e.g. 50000" className="input font-mono" />
          </label>
          <fieldset>
            <legend className="label">Travel style</legend>
            <div className="space-y-2">
              {STYLES.map((s) => (
                <label key={s.key} className={`flex cursor-pointer items-start gap-3 border p-3 transition-colors ${style === s.key ? 'border-ink-900 bg-[#fffdf8] dark:border-sand-100 dark:bg-ink-900' : 'border-sand-300 hover:border-ink-500 dark:border-ink-700'}`}>
                  <input type="radio" name="style" value={s.key} checked={style === s.key} onChange={() => setStyle(s.key)} className="mt-1 accent-marigold-600" />
                  <span className="flex-1">
                    <span className="flex justify-between">
                      <span className="font-medium text-ink-900 dark:text-white">{s.label}{result?.suggestedStyle === s.key && <span className="accent-italic ml-2 text-sm">fits best</span>}</span>
                      <span className="font-mono text-sm">{result ? formatINR(result.styles[s.key].breakdown.total) : '—'}</span>
                    </span>
                    <span className="text-xs text-ink-500">{s.note}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="min-w-0">
          {error && <Alert type="error" className="mb-6">{error}</Alert>}
          {!result ? (
            <div className="grid min-h-64 place-items-center"><Spinner className="size-7 text-marigold-500" /></div>
          ) : (
            <div className={`transition-opacity ${loading ? 'opacity-60' : ''}`}>
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink-900 pb-4 dark:border-ink-300">
                <div>
                  <p className="eyebrow">{result.destination.name}, {days} day{days > 1 ? 's' : ''}, {travellers} {travellers > 1 ? 'people' : 'person'}</p>
                  <p className="font-display text-6xl text-ink-900 sm:text-7xl dark:text-white">{formatINR(b.total)}</p>
                </div>
                <dl className="flex gap-8 text-right">
                  <div><dt className="text-xs text-ink-500">per person</dt><dd className="font-mono text-xl">{formatINR(est.perPerson)}</dd></div>
                  <div><dt className="text-xs text-ink-500">per day</dt><dd className="font-mono text-xl">{formatINR(est.perDay)}</dd></div>
                </dl>
              </div>

              {status && <Alert type={status[0]} className="mt-4">{status[1]}</Alert>}

              {/* Proportional bar */}
              <div className="mt-6 flex h-4 w-full overflow-hidden rounded-sm" aria-hidden="true">
                {PARTS.map(([k, , color]) => (
                  <span key={k} style={{ width: `${(b[k] / b.total) * 100}%`, background: color }} className="transition-all duration-700" title={k} />
                ))}
              </div>

              <table className="mt-6 w-full text-sm">
                <tbody>
                  {PARTS.map(([k, label, color]) => (
                    <tr key={k} className="border-b border-sand-300 dark:border-ink-800">
                      <td className="py-3"><span className="mr-2 inline-block size-3 align-middle" style={{ background: color }} />{label}</td>
                      <td className="py-3 text-right text-ink-500">{Math.round((b[k] / b.total) * 100)}%</td>
                      <td className="py-3 text-right font-mono text-ink-900 dark:text-white">{formatINR(b[k])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-10 grid gap-8 md:grid-cols-2">
                <div>
                  <h2 className="text-2xl text-ink-900 dark:text-white">How this is worked out</h2>
                  <ul className="mt-3 space-y-1.5 text-sm text-ink-600 dark:text-ink-300">
                    {est.assumptions.map((a) => <li key={a}>— {a}</li>)}
                    <li>— Tickets assume about two paid sights a day at {result.destination.name}’s listed entry fees, with ₹200 allowed for any sight whose fee isn’t confirmed</li>
                  </ul>
                  <p className="mt-4 text-xs text-ink-400">These are estimates from our destination cost data, not quotes. Prices change with season and booking time.</p>
                </div>
                <div>
                  <h2 className="text-2xl text-ink-900 dark:text-white">Entry fees at {result.destination.name}</h2>
                  <ul className="mt-3 text-sm">
                    {result.entryFees.map((f) => (
                      <li key={f.name} className="flex justify-between border-b border-dotted border-sand-300 py-1.5 dark:border-ink-700">
                        <span>{f.name}</span><span className="font-mono">{f.fee == null ? 'check at the gate' : f.fee ? formatINR(f.fee) : 'free'}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs text-ink-400">Approximate fees for Indian citizens. Foreign nationals often pay more at ASI monuments.</p>
                </div>
              </div>

              <Link to={`/plan?destination=${slug}`} className="btn-primary nudge mt-10">Turn this into a day-by-day plan <span className="arrow">→</span></Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

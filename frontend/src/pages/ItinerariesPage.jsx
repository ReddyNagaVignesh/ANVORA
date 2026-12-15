import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUp, ArrowDown, Trash2, Plus, Printer, Save, Undo2 } from 'lucide-react';
import { PageHeader, Alert, Spinner } from '../components/ui.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';
import { formatINR } from '../config/modules.js';

const SLOTS = [['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening']];
const MAX_PER_SLOT = 4;
const fmt = (d, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(d).toLocaleDateString('en-IN', opts);
const blank = (slot) => ({ time: { morning: '09:00', afternoon: '14:00', evening: '18:30' }[slot], title: '', description: '', location: '', durationHours: 1, estimatedCost: 0, travelTip: '' });

function Field({ label, className = '', ...props }) {
  return (
    <label className={`block ${className}`}>
      <span className="sr-only">{label}</span>
      <input {...props} aria-label={label} className="w-full border-b border-transparent bg-transparent py-0.5 transition-colors hover:border-sand-300 focus:border-ink-800 focus:outline-none dark:hover:border-ink-600 dark:focus:border-ink-200" />
    </label>
  );
}

export default function ItinerariesPage() {
  useDocumentTitle('My itineraries');
  const [params, setParams] = useSearchParams();
  const [trips, setTrips] = useState(null);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState(null);
  const [saved, setSaved] = useState(null);
  const [saveState, setSaveState] = useState({ status: 'idle', error: '' });
  const selectedId = params.get('trip');

  useEffect(() => {
    api.trips.list().then((d) => setTrips(d.trips)).catch((e) => setError(e.message));
  }, []);

  const trip = useMemo(() => trips?.find((t) => t.id === selectedId) || trips?.[0] || null, [trips, selectedId]);

  useEffect(() => {
    if (!trip) return;
    setDraft({ title: trip.title, plan: structuredClone(trip.plan) });
    setSaved({ title: trip.title, plan: structuredClone(trip.plan) });
  }, [trip]);
  useEffect(() => {
    setSaveState({ status: 'idle', error: '' });
  }, [trip?.id]);

  const dirty = draft && saved && JSON.stringify(draft) !== JSON.stringify(saved);

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!dirty) return undefined;
    const h = (e) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const editActivity = (di, slot, ai, patch) =>
    setDraft((d) => {
      const n = structuredClone(d);
      Object.assign(n.plan.days[di][slot][ai], patch);
      return n;
    });
  const moveActivity = (di, slot, ai, dir) =>
    setDraft((d) => {
      const n = structuredClone(d);
      const list = n.plan.days[di][slot];
      const j = ai + dir;
      if (j < 0 || j >= list.length) return d;
      [list[ai], list[j]] = [list[j], list[ai]];
      return n;
    });
  const removeActivity = (di, slot, ai) =>
    setDraft((d) => {
      const n = structuredClone(d);
      n.plan.days[di][slot].splice(ai, 1);
      return n;
    });
  const addActivity = (di, slot) =>
    setDraft((d) => {
      const n = structuredClone(d);
      n.plan.days[di][slot].push(blank(slot));
      return n;
    });

  const save = async () => {
    setSaveState({ status: 'saving', error: '' });
    // Drop stops left without a name, so the server keeps only real entries.
    const plan = structuredClone(draft.plan);
    plan.days.forEach((day) => SLOTS.forEach(([s]) => { day[s] = day[s].filter((a) => a.title.trim()); }));
    try {
      const { trip: updated } = await api.trips.update(trip.id, { title: draft.title, plan });
      setTrips((ts) => ts.map((t) => (t.id === updated.id ? updated : t)));
      setSaveState({ status: 'saved', error: '' });
    } catch (e) {
      setSaveState({ status: 'idle', error: e.message });
    }
  };

  if (error) return <div className="container-page py-16"><Alert type="error">{error}</Alert></div>;
  if (!trips) return <div className="grid min-h-[60vh] place-items-center"><Spinner className="size-8 text-marigold-500" /></div>;

  if (trips.length === 0) {
    return (
      <>
        <PageHeader eyebrow="My itineraries" title="Nothing to edit yet" subtitle="Plans you save show up here, where you can change stops and times and print them." />
        <div className="container-page py-12"><Link to="/plan" className="btn-primary nudge">Make your first plan <span className="arrow">→</span></Link></div>
      </>
    );
  }

  return (
    <>
      <PageHeader eyebrow="My itineraries" title="Edit your day-by-day plans" subtitle="Click any time, stop or note to change it. Reorder with the arrows, then save. Print gives you a clean PDF." />

      <div className="container-page grid gap-10 py-10 lg:grid-cols-[260px_1fr]">
        <nav aria-label="Saved trips" className="no-print lg:sticky lg:top-24 lg:self-start">
          <p className="small-caps text-xs text-ink-500">Saved trips</p>
          <ul className="mt-2">
            {trips.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (dirty && !window.confirm('You have unsaved changes. Switch trip anyway?')) return;
                    setParams({ trip: t.id });
                  }}
                  className={`w-full border-l-2 py-2 pl-3 text-left transition-colors ${trip?.id === t.id ? 'border-marigold-500 bg-sand-100 dark:bg-ink-800/60' : 'border-transparent hover:border-sand-300'}`}
                >
                  <span className="block font-display text-lg leading-tight text-ink-900 dark:text-white">{t.title}</span>
                  <span className="text-xs text-ink-500">{fmt(t.startDate, { day: 'numeric', month: 'short', year: 'numeric' })} · {t.plan.days.length} days</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {draft && (
          <article className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink-900 pb-4 dark:border-ink-300">
              <div className="min-w-0 flex-1">
                <p className="eyebrow">{trip.destinationName} · {fmt(trip.startDate)} – {fmt(trip.endDate)} · {trip.travellers} {trip.travellers > 1 ? 'people' : 'person'}</p>
                <input
                  value={draft.title}
                  maxLength={120}
                  onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                  aria-label="Trip title"
                  className="w-full border-b border-transparent bg-transparent font-display text-4xl text-ink-900 hover:border-sand-300 focus:border-ink-800 focus:outline-none dark:text-white"
                />
              </div>
              <div className="no-print flex gap-2">
                {dirty && (
                  <button type="button" onClick={() => setDraft(structuredClone(saved))} className="btn-ghost"><Undo2 className="size-4" /> Undo changes</button>
                )}
                <button type="button" onClick={() => window.print()} className="btn-outline"><Printer className="size-4" /> Print / PDF</button>
                <button type="button" onClick={save} disabled={!dirty || saveState.status === 'saving'} className="btn-primary">
                  {saveState.status === 'saving' ? <Spinner className="size-4" /> : <Save className="size-4" />} {dirty ? 'Save' : saveState.status === 'saved' ? 'Saved' : 'Save'}
                </button>
              </div>
            </div>
            {saveState.error && <Alert type="error" className="mt-4">{saveState.error}</Alert>}

            <ol className="mt-6 space-y-10">
              {draft.plan.days.map((day, di) => (
                <li key={day.day} className="break-inside-avoid" data-reveal>
                  <div className="flex items-baseline gap-4">
                    <span className="numeral text-5xl leading-none text-marigold-500">{day.day}</span>
                    <div className="min-w-0 flex-1">
                      <p className="small-caps text-xs text-ink-500">{fmt(day.date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                      <Field label={`Day ${day.day} theme`} value={day.theme} maxLength={140}
                        onChange={(e) => setDraft((d) => { const n = structuredClone(d); n.plan.days[di].theme = e.target.value; return n; })}
                        className="font-display text-2xl text-ink-900 dark:text-white" />
                    </div>
                  </div>

                  <div className="mt-3 grid gap-4 md:grid-cols-3">
                    {SLOTS.map(([slot, label]) => (
                      <div key={slot} className="card p-3">
                        <p className="small-caps mb-1 text-xs text-marigold-600 dark:text-marigold-300">{label}</p>
                        <ul className="divide-y divide-sand-300 dark:divide-ink-700">
                          {day[slot].map((a, ai) => (
                            <li key={ai} className="group py-2">
                              <div className="flex items-start gap-2">
                                <Field label="Time" value={a.time} maxLength={10} onChange={(e) => editActivity(di, slot, ai, { time: e.target.value })} className="w-14 shrink-0 font-mono text-sm text-marigold-600 dark:text-marigold-300" />
                                <div className="min-w-0 flex-1">
                                  <Field label="Stop" value={a.title} placeholder="Where to?" maxLength={140} onChange={(e) => editActivity(di, slot, ai, { title: e.target.value })} className="font-medium text-ink-900 dark:text-white" />
                                  <Field label="Area" value={a.location} placeholder="Area" maxLength={120} onChange={(e) => editActivity(di, slot, ai, { location: e.target.value })} className="text-xs text-ink-500" />
                                  <Field label="Note" value={a.description} placeholder="Note" maxLength={500} onChange={(e) => editActivity(di, slot, ai, { description: e.target.value })} className="text-xs text-ink-600 dark:text-ink-300" />
                                  {a.travelTip && <p className="mt-0.5 text-[11px] text-ink-400 italic">↳ {a.travelTip}</p>}
                                </div>
                              </div>
                              <div className="no-print mt-1 flex justify-end gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                                <button type="button" onClick={() => moveActivity(di, slot, ai, -1)} disabled={ai === 0} className="grid size-7 place-items-center hover:bg-sand-100 disabled:opacity-30 dark:hover:bg-ink-800" aria-label="Move up"><ArrowUp className="size-3.5" /></button>
                                <button type="button" onClick={() => moveActivity(di, slot, ai, 1)} disabled={ai === day[slot].length - 1} className="grid size-7 place-items-center hover:bg-sand-100 disabled:opacity-30 dark:hover:bg-ink-800" aria-label="Move down"><ArrowDown className="size-3.5" /></button>
                                <button type="button" onClick={() => removeActivity(di, slot, ai)} className="grid size-7 place-items-center text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10" aria-label="Remove stop"><Trash2 className="size-3.5" /></button>
                              </div>
                            </li>
                          ))}
                        </ul>
                        {day[slot].length < MAX_PER_SLOT && (
                          <button type="button" onClick={() => addActivity(di, slot)} className="no-print mt-1 flex items-center gap-1 text-sm text-ink-500 hover:text-marigold-600"><Plus className="size-3.5" /> Add a stop</button>
                        )}
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ol>

            {draft.plan.budgetBreakdown?.total > 0 && (
              <p className="mt-10 border-t border-sand-300 pt-4 text-sm text-ink-500 dark:border-ink-700">
                Estimated total when planned: <span className="font-mono text-ink-900 dark:text-white">{formatINR(draft.plan.budgetBreakdown.total)}</span>
              </p>
            )}
          </article>
        )}
      </div>
    </>
  );
}

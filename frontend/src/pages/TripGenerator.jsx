import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Minus, Plus, CalendarDays, Save, Printer, RotateCcw, Check, MapPin, Route, Wallet, Utensils,
} from 'lucide-react';
import { PageHeader, Field, Alert, Spinner } from '../components/ui.jsx';
import SmartImage from '../components/SmartImage.jsx';
import TripPlanView from '../components/trip/TripPlanView.jsx';
import { useDestinations } from '../hooks/useDestinations.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { INTERESTS, formatINR } from '../config/modules.js';

const PENDING_KEY = 'atp-pending-trip';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const BUDGET_PRESETS = [15000, 30000, 60000, 100000];
const STYLES = [
  { value: '', label: 'Auto', hint: 'Best fit for budget' },
  { value: 'budget', label: 'Budget', hint: 'Hostels, trains' },
  { value: 'standard', label: 'Standard', hint: '3★ hotels' },
  { value: 'luxury', label: 'Luxury', hint: 'Premium stays' },
];
const LOADING_STEPS = [
  { icon: MapPin, text: 'Finding the best attractions' },
  { icon: Route, text: 'Grouping nearby stops by day' },
  { icon: Wallet, text: 'Estimating your budget' },
  { icon: Utensils, text: 'Adding food and local tips' },
];

const isoDate = (d) => {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return isoDate(d);
};
const dayCount = (a, b) => (a && b ? Math.round((new Date(b) - new Date(a)) / 86400000) + 1 : 0);

export function validateTripForm(f, today = isoDate(new Date())) {
  const e = {};
  if (!f.destination.trim()) e.destination = 'Choose a destination.';
  if (!f.startDate) e.startDate = 'Choose a start date.';
  else if (f.startDate < today) e.startDate = 'Start date cannot be in the past.';
  if (!f.endDate) e.endDate = 'Choose an end date.';
  else if (f.startDate && f.endDate < f.startDate) e.endDate = 'End date must be on or after the start date.';
  else if (dayCount(f.startDate, f.endDate) > 14) e.endDate = 'Trips can be at most 14 days long.';
  const t = Number(f.travellers);
  if (!Number.isInteger(t) || t < 1 || t > 20) e.travellers = 'Travellers must be between 1 and 20.';
  const b = Number(f.budget);
  if (!f.budget || Number.isNaN(b)) e.budget = 'Enter your total budget.';
  else if (b < 1000) e.budget = 'Budget must be at least ₹1,000.';
  else if (b > 10_000_000) e.budget = 'Budget looks too large. Enter up to ₹1,00,00,000.';
  if (f.interests.length > 8) e.interests = 'Choose up to 8 interests.';
  return e;
}

export default function TripGenerator() {
  useDocumentTitle('AI Trip Generator');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { destinations } = useDestinations();
  const resultRef = useRef(null);

  const [form, setForm] = useState({
    destination: '',
    startDate: addDays(14),
    endDate: addDays(17),
    travellers: 2,
    budget: '40000',
    travelStyle: '',
    interests: ['heritage', 'food'],
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | loading | done
  const [serverError, setServerError] = useState('');
  const [trip, setTrip] = useState(null);
  const [saveState, setSaveState] = useState({ status: 'idle', id: null, error: '' });
  const [loadingStep, setLoadingStep] = useState(0);
  const [aiStatus, setAiStatus] = useState(null);

  useEffect(() => {
    api.health().then((d) => setAiStatus(d.ai)).catch(() => setAiStatus(null));
  }, []);

  // Pre-fill the destination from ?destination=slug once destinations load.
  useEffect(() => {
    const slug = params.get('destination');
    if (!slug || !destinations.length) return;
    const match = destinations.find((d) => d.slug === slug);
    if (!match) return;
    setForm((f) => ({ ...f, destination: match.name }));
    // Someone may have pressed the button before the list arrived; clear that stale error.
    setErrors((e) => (e.destination ? { ...e, destination: undefined } : e));
  }, [params, destinations]);

  // Restore a plan the user generated before being sent to log in.
  useEffect(() => {
    const pending = sessionStorage.getItem(PENDING_KEY);
    if (pending) {
      try {
        setTrip(JSON.parse(pending));
        setStatus('done');
      } catch {
        /* ignore a corrupt entry */
      }
      sessionStorage.removeItem(PENDING_KEY);
    }
  }, []);

  useEffect(() => {
    if (status !== 'loading') return;
    setLoadingStep(0);
    const id = setInterval(() => setLoadingStep((s) => Math.min(s + 1, LOADING_STEPS.length - 1)), 900);
    return () => clearInterval(id);
  }, [status]);

  const selected = useMemo(
    () => destinations.find((d) => d.name.toLowerCase() === form.destination.trim().toLowerCase()),
    [destinations, form.destination]
  );
  const days = dayCount(form.startDate, form.endDate);

  const update = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const toggleInterest = (value) =>
    update('interests', form.interests.includes(value) ? form.interests.filter((i) => i !== value) : [...form.interests, value]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validateTripForm(form);
    setErrors(found);
    setServerError('');
    if (Object.keys(found).length) {
      document.getElementById(Object.keys(found)[0])?.focus();
      return;
    }

    setStatus('loading');
    setSaveState({ status: 'idle', id: null, error: '' });
    try {
      const { trip: generated } = await api.trips.generate({
        destination: selected?.slug || form.destination.trim(),
        startDate: form.startDate,
        endDate: form.endDate,
        travellers: Number(form.travellers),
        budget: Number(form.budget),
        travelStyle: form.travelStyle || undefined,
        interests: form.interests,
      });
      setTrip(generated);
      setStatus('done');
      requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch (err) {
      setStatus(trip ? 'done' : 'idle');
      if (err.details) setErrors(err.fieldErrors());
      setServerError(err.message);
    }
  };

  const handleSave = async () => {
    if (!user) {
      sessionStorage.setItem(PENDING_KEY, JSON.stringify(trip));
      navigate('/login', { state: { from: '/plan', reason: 'Log in to save your trip. Your plan will be waiting for you.' } });
      return;
    }
    setSaveState({ status: 'saving', id: null, error: '' });
    try {
      const { trip: saved } = await api.trips.save(trip);
      setSaveState({ status: 'saved', id: saved.id, error: '' });
    } catch (err) {
      setSaveState({ status: 'idle', id: null, error: err.message });
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Trip planner"
        title="Where, when, and how much?"
        subtitle="Fill in the left side. The plan shows up on the right: each day split into morning, afternoon and evening, with costs."
      />

      <div className="container-page grid gap-8 py-10 lg:grid-cols-[400px_1fr]">
        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="card h-fit space-y-5 p-5 sm:p-6 lg:sticky lg:top-24" aria-label="Trip details">
          {aiStatus && (
            <p className={`border-l-2 pl-3 text-xs ${aiStatus.mode === 'live' ? 'border-lagoon-600 text-lagoon-800 dark:text-lagoon-200' : 'border-marigold-500 text-marigold-700 dark:text-marigold-200'}`}>
              {aiStatus.note}
            </p>
          )}

          <Field label="Destination" htmlFor="destination" error={errors.destination}>
            <input
              id="destination"
              list="destination-options"
              className={`input ${errors.destination ? 'input-error' : ''}`}
              placeholder="Search Jaipur, Goa, Munnar…"
              value={form.destination}
              onChange={(e) => update('destination', e.target.value)}
              aria-invalid={Boolean(errors.destination)}
              aria-describedby={errors.destination ? 'destination-error' : undefined}
              autoComplete="off"
            />
            <datalist id="destination-options">
              {destinations.map((d) => <option key={d.slug} value={d.name}>{d.state}</option>)}
            </datalist>
          </Field>

          {selected && (
            <div className="flex gap-3 rounded-xl border border-sand-200 p-2.5 dark:border-ink-700">
              <SmartImage src={selected.image} alt={selected.name} sizes="64px" className="size-16 shrink-0 rounded-lg" />
              <div className="min-w-0 text-xs">
                <p className="font-bold text-ink-900 dark:text-white">{selected.name}, {selected.state}</p>
                <p className="mt-0.5 text-ink-500 dark:text-ink-300">
                  Best: {selected.bestMonths.map((m) => MONTHS[m - 1]).join(', ')}
                </p>
                <p className="text-ink-500 dark:text-ink-300">Ideal stay: {selected.idealDays}+ days</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label="Start date" htmlFor="startDate" error={errors.startDate}>
              <input
                id="startDate"
                type="date"
                min={isoDate(new Date())}
                className={`input ${errors.startDate ? 'input-error' : ''}`}
                value={form.startDate}
                onChange={(e) => update('startDate', e.target.value)}
                aria-invalid={Boolean(errors.startDate)}
              />
            </Field>
            <Field label="End date" htmlFor="endDate" error={errors.endDate}>
              <input
                id="endDate"
                type="date"
                min={form.startDate || isoDate(new Date())}
                className={`input ${errors.endDate ? 'input-error' : ''}`}
                value={form.endDate}
                onChange={(e) => update('endDate', e.target.value)}
                aria-invalid={Boolean(errors.endDate)}
              />
            </Field>
          </div>
          {days > 0 && days <= 14 && !errors.endDate && (
            <p className="-mt-3 flex items-center gap-1.5 text-xs font-semibold text-lagoon-700 dark:text-lagoon-300">
              <CalendarDays className="size-3.5" /> {days} day{days > 1 ? 's' : ''}, {Math.max(days - 1, 1)} night{days > 2 ? 's' : ''}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label="Travellers" htmlFor="travellers" error={errors.travellers}>
              <div className="flex items-center rounded-xl border border-sand-300 dark:border-ink-600">
                <button type="button" className="grid size-10 place-items-center text-ink-500 hover:text-lagoon-700 disabled:opacity-40" onClick={() => update('travellers', Math.max(1, Number(form.travellers) - 1))} disabled={form.travellers <= 1} aria-label="Fewer travellers">
                  <Minus className="size-4" />
                </button>
                <input
                  id="travellers"
                  type="number"
                  min="1"
                  max="20"
                  className="w-full bg-transparent text-center text-sm font-bold focus:outline-none"
                  value={form.travellers}
                  onChange={(e) => update('travellers', e.target.value === '' ? '' : Number(e.target.value))}
                  aria-invalid={Boolean(errors.travellers)}
                />
                <button type="button" className="grid size-10 place-items-center text-ink-500 hover:text-lagoon-700 disabled:opacity-40" onClick={() => update('travellers', Math.min(20, Number(form.travellers) + 1))} disabled={form.travellers >= 20} aria-label="More travellers">
                  <Plus className="size-4" />
                </button>
              </div>
            </Field>
            <Field label="Total budget (₹)" htmlFor="budget" error={errors.budget}>
              <input
                id="budget"
                type="number"
                inputMode="numeric"
                min="1000"
                step="500"
                className={`input ${errors.budget ? 'input-error' : ''}`}
                value={form.budget}
                onChange={(e) => update('budget', e.target.value)}
                aria-invalid={Boolean(errors.budget)}
              />
            </Field>
          </div>
          <div className="-mt-2 flex flex-wrap gap-1.5">
            {BUDGET_PRESETS.map((p) => (
              <button key={p} type="button" onClick={() => update('budget', String(p))} className={`chip py-1 text-xs ${Number(form.budget) === p ? 'chip-active' : ''}`}>
                {formatINR(p)}
              </button>
            ))}
          </div>

          <fieldset>
            <legend className="label">Travel style</legend>
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-sand-100 p-1 dark:bg-ink-800">
              {STYLES.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  title={s.hint}
                  aria-pressed={form.travelStyle === s.value}
                  onClick={() => update('travelStyle', s.value)}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${form.travelStyle === s.value ? 'bg-white text-lagoon-800 shadow-soft dark:bg-ink-700 dark:text-white' : 'text-ink-500 hover:text-ink-800 dark:text-ink-300'}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-ink-400">{STYLES.find((s) => s.value === form.travelStyle)?.hint}</p>
          </fieldset>

          <fieldset>
            <legend className="label">Interests <span className="font-normal text-ink-400">(optional)</span></legend>
            <div className="flex flex-wrap gap-2">
              {INTERESTS.map((i) => {
                const on = form.interests.includes(i.value);
                return (
                  <button key={i.value} type="button" aria-pressed={on} onClick={() => toggleInterest(i.value)} className={`chip ${on ? 'chip-active' : ''}`}>
                    {on && <Check className="size-3.5" aria-hidden="true" />} {i.label}
                  </button>
                );
              })}
            </div>
            {errors.interests && <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">{errors.interests}</p>}
          </fieldset>

          {serverError && <Alert type="error">{serverError}</Alert>}

          <button type="submit" className="btn-primary w-full py-3 text-base" disabled={status === 'loading'}>
            {status === 'loading' ? <><Spinner /> Working it out…</> : trip ? 'Make a new plan' : 'Make my plan'}
          </button>
        </form>

        {/* Result */}
        <div ref={resultRef} className="min-w-0 scroll-mt-24" aria-live="polite">
          {status === 'loading' ? (
            <LoadingState step={loadingStep} destination={form.destination} />
          ) : trip ? (
            <TripPlanView
              trip={trip}
              actions={
                <>
                  {saveState.status === 'saved' ? (
                    <Link to="/dashboard" className="btn-primary"><Check className="size-4" /> Saved · view in dashboard</Link>
                  ) : (
                    <button type="button" onClick={handleSave} className="btn-primary" disabled={saveState.status === 'saving'}>
                      {saveState.status === 'saving' ? <Spinner className="size-4" /> : <Save className="size-4" />}
                      {user ? 'Save trip' : 'Log in to save'}
                    </button>
                  )}
                  <button type="button" onClick={() => window.print()} className="btn-outline"><Printer className="size-4" /> Print / PDF</button>
                  <button type="button" onClick={handleSubmit} className="btn-ghost"><RotateCcw className="size-4" /> Regenerate</button>
                  {saveState.error && <Alert type="error" className="w-full">{saveState.error}</Alert>}
                </>
              }
            />
          ) : (
            <EmptyState />
          )}
        </div>
      </div>
    </>
  );
}

function LoadingState({ step, destination }) {
  return (
    <div className="card grid min-h-[480px] place-items-center p-8">
      <div className="w-full max-w-sm text-center">
        <h2 className="text-3xl text-ink-900 dark:text-white">Planning {destination || 'your trip'}…</h2>
        <ul className="mt-6 space-y-3 text-left">
          {LOADING_STEPS.map((s, i) => (
            <li key={s.text} className={`flex items-center gap-3 text-sm transition ${i <= step ? 'text-ink-800 dark:text-ink-100' : 'text-ink-300 dark:text-ink-600'}`}>
              {i < step ? <Check className="size-4 text-lagoon-600" /> : i === step ? <Spinner className="size-4 text-marigold-500" /> : <s.icon className="size-4" />}
              {s.text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="card grid min-h-[480px] place-items-center border-dashed p-8 text-center">
      <div className="max-w-sm">
        <h2 className="font-display text-3xl text-ink-400 italic dark:text-ink-500">Your plan goes here.</h2>
        <p className="mt-3 text-sm text-ink-500 dark:text-ink-300">
          Fill in the form and press <strong className="font-medium">Make my plan</strong>.
        </p>
      </div>
    </div>
  );
}

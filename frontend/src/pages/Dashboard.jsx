import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarDays, Users, Trash2, ArrowRight, Plane, Lock, Check } from 'lucide-react';
import { PageHeader, Alert, Spinner, SourceBadge, Field } from '../components/ui.jsx';
import SmartImage from '../components/SmartImage.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';
import { INTERESTS, formatINR } from '../config/modules.js';

const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const TABS = [
  { value: 'upcoming', label: 'Upcoming trips' },
  { value: 'past', label: 'Past trips' },
  { value: 'all', label: 'My trips' },
  { value: 'profile', label: 'Profile settings' },
];

const EMPTY = {
  upcoming: ['No upcoming trips', 'Plan a trip with dates ahead, then press Save trip and it will show up here.'],
  past: ['No past trips yet', 'Trips move here once their last day has gone by.'],
  all: ['Nothing saved yet', 'Make a plan, then press Save trip and it will show up here.'],
};

export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'upcoming';
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.trips
      .list()
      .then((d) => setTrips(d.trips))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const remove = async (trip) => {
    if (!window.confirm(`Delete "${trip.title}"? This cannot be undone.`)) return;
    try {
      await api.trips.remove(trip.id);
      setTrips((t) => t.filter((x) => x.id !== trip.id));
    } catch (e) {
      setError(e.message);
    }
  };

  const today = new Date(new Date().toDateString());
  const upcoming = trips
    .filter((t) => new Date(t.endDate) >= today)
    .sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
  const past = trips.filter((t) => new Date(t.endDate) < today);
  const totalBudget = trips.reduce((s, t) => s + (t.plan?.budgetBreakdown?.total || 0), 0);
  const places = new Set(trips.map((t) => t.destinationName)).size;
  const shown = { upcoming, past, all: trips }[tab];
  const counts = { upcoming: upcoming.length, past: past.length, all: trips.length };

  return (
    <>
      <PageHeader eyebrow="My trips" title={`Namaste, ${user.name.split(' ')[0]}.`} subtitle="Everything you have saved, soonest first.">
        <dl className="mt-8 flex max-w-2xl flex-wrap gap-x-10 gap-y-4 border-t border-sand-300 pt-4 dark:border-ink-700">
          <Stat label="Coming up" value={upcoming.length} />
          <Stat label="Places" value={places} />
          <Stat label="Planned spend" value={formatINR(totalBudget)} />
        </dl>
      </PageHeader>

      <div className="container-page py-10">
        <div role="tablist" aria-label="Dashboard sections" className="mb-8 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={tab === t.value}
              onClick={() => setParams(t.value === 'upcoming' ? {} : { tab: t.value }, { replace: true })}
              className={`chip ${tab === t.value ? 'chip-active' : ''}`}
            >
              {t.label}
              {t.value in counts && !loading && <span className="font-mono text-xs opacity-70">{counts[t.value]}</span>}
            </button>
          ))}
        </div>

        {tab === 'profile' ? (
          <ProfileSettings />
        ) : (
          <>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-3xl text-ink-900 dark:text-white">{TABS.find((t) => t.value === tab).label}</h2>
              <Link to="/plan" className="btn-primary">New plan</Link>
            </div>

            {error && <Alert type="error" className="mb-6">{error}</Alert>}

            {loading ? (
              <div className="grid place-items-center py-20 text-lagoon-600"><Spinner className="size-8" /></div>
            ) : shown.length === 0 ? (
              <div className="card border-dashed p-12 text-center">
                <Plane className="mx-auto size-10 text-ink-300" aria-hidden="true" />
                <h3 className="mt-4 text-2xl text-ink-900 dark:text-white">{EMPTY[tab][0]}</h3>
                <p className="mt-2 text-sm text-ink-500">{EMPTY[tab][1]}</p>
                {tab !== 'past' && (
                  <Link to="/plan" className="btn-primary mt-6">Plan {trips.length ? 'a trip' : 'my first trip'} <ArrowRight className="size-4" /></Link>
                )}
              </div>
            ) : (
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {shown.map((t) => (
                  <TripCard key={t.id} trip={t} onDelete={remove} />
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </>
  );
}

function TripCard({ trip: t, onDelete }) {
  return (
    <li className="card group flex flex-col overflow-hidden">
      <Link to={`/trips/${t.id}`} className="relative block h-40 overflow-hidden">
        <SmartImage src={t.destination?.image} alt={t.destinationName} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="size-full transition duration-500 group-hover:opacity-90" />
        <span className="absolute top-3 left-3"><SourceBadge source={t.source} provider={t.provider} /></span>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <Link to={`/trips/${t.id}`} className="font-display text-xl text-ink-900 hover:underline dark:text-white">{t.title}</Link>
        <div className="mt-2 space-y-1 text-sm text-ink-500 dark:text-ink-300">
          <p className="flex items-center gap-1.5"><CalendarDays className="size-4" /> {fmt(t.startDate)} – {fmt(t.endDate)}</p>
          <p className="flex items-center gap-1.5"><Users className="size-4" /> {t.travellers} · {formatINR(t.plan?.budgetBreakdown?.total)} est.</p>
        </div>
        <div className="mt-auto flex justify-between pt-4">
          <Link to={`/trips/${t.id}`} className="btn-outline py-2">View plan</Link>
          <button type="button" onClick={() => onDelete(t)} className="btn-ghost py-2 text-red-600 dark:text-red-400" aria-label={`Delete ${t.title}`}>
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
    </li>
  );
}

const STYLES = [
  { value: 'budget', label: 'Budget', hint: 'Hostels, trains' },
  { value: 'standard', label: 'Standard', hint: '3★ hotels' },
  { value: 'luxury', label: 'Luxury', hint: 'Premium stays' },
];

const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

const fromUser = (u) => ({
  name: u.name || '',
  homeCity: u.homeCity || '',
  travelStyle: u.preferences?.travelStyle || 'standard',
  interests: u.preferences?.interests || [],
});

function ProfileSettings() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(() => fromUser(user));
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setStatus(null);
  };
  const toggleInterest = (v) =>
    set('interests', form.interests.includes(v) ? form.interests.filter((x) => x !== v) : [...form.interests, v]);

  const nameError = form.name.trim().length < 2 ? 'Name must be 2–60 characters.' : '';
  const original = fromUser(user);
  const changed = JSON.stringify(form) !== JSON.stringify(original);

  const save = async (e) => {
    e.preventDefault();
    if (nameError || !changed) return;
    setSaving(true);
    try {
      const d = await api.auth.update({
        name: form.name.trim(),
        homeCity: form.homeCity.trim(),
        preferences: { travelStyle: form.travelStyle, interests: form.interests },
      });
      setUser(d.user);
      setForm(fromUser(d.user));
      setStatus({ type: 'success', text: 'Your profile is saved.' });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
      <aside className="card flex flex-col items-center p-6 text-center lg:self-start">
        {user.avatar ? (
          <img src={user.avatar} alt="" referrerPolicy="no-referrer" className="size-24 rounded-full object-cover" />
        ) : (
          <span className="grid size-24 place-items-center rounded-full bg-ink-900 font-display text-3xl text-sand-50 dark:bg-sand-100 dark:text-ink-950" aria-hidden="true">
            {initials(user.name)}
          </span>
        )}
        <p className="mt-4 font-display text-2xl text-ink-900 dark:text-white">{user.name}</p>
        <p className="mt-1 text-sm break-all text-ink-500 dark:text-ink-300">{user.email}</p>
        {user.homeCity && <p className="mt-1 text-sm text-ink-500 dark:text-ink-300">From {user.homeCity}</p>}
        {user.createdAt && <p className="mt-4 text-xs text-ink-400">Member since {fmt(user.createdAt)}</p>}
      </aside>

      <form onSubmit={save} className="card space-y-6 p-6" noValidate>
        <h2 className="text-3xl text-ink-900 dark:text-white">Profile settings</h2>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Name" htmlFor="profile-name" error={nameError}>
            <input
              id="profile-name"
              className={`input ${nameError ? 'input-error' : ''}`}
              value={form.name}
              maxLength={60}
              autoComplete="name"
              onChange={(e) => set('name', e.target.value)}
              aria-invalid={Boolean(nameError)}
            />
          </Field>
          <Field label="Email" htmlFor="profile-email" hint="Your sign-in email can't be changed here.">
            <div className="relative">
              <input id="profile-email" className="input pr-9 opacity-75" value={user.email} readOnly />
              <Lock className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
            </div>
          </Field>
          <Field label="Home city" htmlFor="profile-city" hint="Where your trips usually start.">
            <input
              id="profile-city"
              className="input"
              value={form.homeCity}
              maxLength={60}
              placeholder="e.g. Guntur"
              autoComplete="address-level2"
              onChange={(e) => set('homeCity', e.target.value)}
            />
          </Field>
          <Field label="Travel style" htmlFor="profile-style">
            <div id="profile-style" role="radiogroup" aria-label="Travel style" className="grid grid-cols-3 gap-1 rounded-xl bg-sand-100 p-1 dark:bg-ink-800">
              {STYLES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  role="radio"
                  aria-checked={form.travelStyle === s.value}
                  onClick={() => set('travelStyle', s.value)}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${form.travelStyle === s.value ? 'bg-white text-lagoon-800 shadow-soft dark:bg-ink-700 dark:text-white' : 'text-ink-500 hover:text-ink-800 dark:text-ink-300'}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-ink-400">{STYLES.find((s) => s.value === form.travelStyle)?.hint}</p>
          </Field>
        </div>

        <fieldset>
          <legend className="label">Interests</legend>
          <div className="flex flex-wrap gap-2">
            {INTERESTS.map((i) => {
              const on = form.interests.includes(i.value);
              return (
                <button key={i.value} type="button" aria-pressed={on} onClick={() => toggleInterest(i.value)} className={`chip ${on ? 'chip-active' : ''}`}>
                  {on && <Check className="size-3.5" aria-hidden="true" />}
                  {i.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        {status && <Alert type={status.type}>{status.text}</Alert>}

        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn-primary" disabled={saving || !changed || Boolean(nameError)}>
            {saving ? <Spinner className="size-4" /> : null} Save changes
          </button>
          {changed && (
            <button type="button" className="btn-ghost" onClick={() => { setForm(original); setStatus(null); }}>
              Undo changes
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div>
      <dt className="text-sm text-ink-500 dark:text-ink-400">{label}</dt>
      <dd className="font-mono text-2xl text-ink-900 dark:text-white">{value}</dd>
    </div>
  );
}

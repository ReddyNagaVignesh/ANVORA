import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarDays, Users, Trash2, ArrowRight, Plane, Lock, Check, LogOut, ShieldCheck } from 'lucide-react';
import { PageHeader, Alert, Spinner, SourceBadge, Field } from '../components/ui.jsx';
import SmartImage from '../components/SmartImage.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';
import { useDestinations } from '../hooks/useDestinations.js';
import { INTERESTS, formatINR } from '../config/modules.js';
import Overview, { Avatar, STYLES, fmt, summarise, tripDays } from './DashboardOverview.jsx';

const TABS = [
  { value: 'overview', label: 'Overview' },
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
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'overview';
  const { destinations, loading: loadingPlaces } = useDestinations();
  const showTab = (value) => {
    setParams(value === 'overview' ? {} : { tab: value }, { replace: true });
    window.scrollTo({ top: document.getElementById('dashboard-tabs')?.offsetTop - 80 || 0, behavior: 'smooth' });
  };
  // Leave the page first, so the sign-in guard on this page doesn't send you to the login screen.
  const signOut = () => {
    navigate('/', { replace: true, flushSync: true });
    logout();
  };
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

  const { upcoming, past, spend: totalBudget, states } = summarise(trips, destinations, user);
  const places = new Set(trips.map((t) => t.destinationName)).size;
  const travelDays = trips.reduce((s, t) => s + tripDays(t), 0);
  const shown = { upcoming, past, all: trips }[tab];
  const counts = { upcoming: upcoming.length, past: past.length, all: trips.length };

  return (
    <>
      <PageHeader eyebrow="My trips" title={`Namaste, ${user.name.split(' ')[0]}.`} subtitle="Your trips, your profile and places picked for you.">
        <dl className="mt-8 flex max-w-3xl flex-wrap gap-x-10 gap-y-4 border-t border-sand-300 pt-4 dark:border-ink-700">
          <Stat label="Coming up" value={loading ? '–' : upcoming.length} />
          <Stat label="Places" value={loading ? '–' : places} />
          <Stat label="States" value={loading || loadingPlaces ? '–' : states.size} />
          <Stat label="Days of travel" value={loading ? '–' : travelDays} />
          <Stat label="Planned spend" value={loading ? '–' : formatINR(totalBudget)} />
        </dl>
      </PageHeader>

      <div className="container-page py-10">
        <div id="dashboard-tabs" role="tablist" aria-label="Dashboard sections" className="mb-8 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={tab === t.value}
              onClick={() => setParams(t.value === 'overview' ? {} : { tab: t.value }, { replace: true })}
              className={`chip ${tab === t.value ? 'chip-active' : ''}`}
            >
              {t.label}
              {t.value in counts && !loading && <span className="font-mono text-xs opacity-70">{counts[t.value]}</span>}
            </button>
          ))}
        </div>

        {tab === 'overview' ? (
          loading ? (
            <div className="grid place-items-center py-20 text-lagoon-600"><Spinner className="size-8" /></div>
          ) : (
            <>
              {error && <Alert type="error" className="mb-6">{error}</Alert>}
              <Overview user={user} trips={trips} destinations={destinations} loadingPlaces={loadingPlaces} onTab={showTab} onSignOut={signOut} />
            </>
          )
        ) : tab === 'profile' ? (
          <ProfileSettings onSignOut={signOut} />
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

const fromUser = (u) => ({
  name: u.name || '',
  homeCity: u.homeCity || '',
  travelStyle: u.preferences?.travelStyle || 'standard',
  interests: u.preferences?.interests || [],
});

function ProfileSettings({ onSignOut }) {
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
      <aside className="space-y-6 lg:self-start">
        <div className="card flex flex-col items-center p-6 text-center">
          <Avatar user={user} />
          <p className="mt-4 font-display text-2xl text-ink-900 dark:text-white">{user.name}</p>
          <p className="mt-1 text-sm break-all text-ink-500 dark:text-ink-300">{user.email}</p>
          {user.homeCity && <p className="mt-1 text-sm text-ink-500 dark:text-ink-300">From {user.homeCity}</p>}
          {user.createdAt && <p className="mt-4 text-xs text-ink-400">Member since {fmt(user.createdAt)}</p>}
        </div>

        <section className="card p-6" aria-labelledby="account-heading">
          <h2 id="account-heading" className="flex items-center gap-2 font-display text-xl text-ink-900 dark:text-white">
            <ShieldCheck className="size-5 text-lagoon-600 dark:text-lagoon-300" aria-hidden="true" /> Account
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-ink-500 dark:text-ink-400">Sign-in email</dt>
              <dd className="break-all text-ink-800 dark:text-ink-100">{user.email}</dd>
            </div>
            {user.updatedAt && (
              <div>
                <dt className="text-ink-500 dark:text-ink-400">Profile last changed</dt>
                <dd className="text-ink-800 dark:text-ink-100">{fmt(user.updatedAt)}</dd>
              </div>
            )}
          </dl>
          <p className="mt-4 text-xs text-ink-500 dark:text-ink-400">
            Only you can see your profile and saved trips. Read how we use your data in the <Link to="/privacy" className="underline">privacy page</Link>. To delete your account, ask us on the <Link to="/contact" className="underline">contact page</Link>.
          </p>
          <button type="button" onClick={onSignOut} className="btn-outline mt-5 w-full py-2"><LogOut className="size-4" /> Sign out</button>
        </section>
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

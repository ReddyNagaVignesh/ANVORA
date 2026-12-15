import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Users, Trash2, ArrowRight, Plane } from 'lucide-react';
import { PageHeader, Alert, Spinner, SourceBadge } from '../components/ui.jsx';
import SmartImage from '../components/SmartImage.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';
import { formatINR } from '../config/modules.js';

const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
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
  const upcoming = trips.filter((t) => new Date(t.endDate) >= today);
  const totalBudget = trips.reduce((s, t) => s + (t.plan?.budgetBreakdown?.total || 0), 0);
  const places = new Set(trips.map((t) => t.destinationName)).size;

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
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-3xl text-ink-900 dark:text-white">Saved trips</h2>
          <Link to="/plan" className="btn-primary">New plan</Link>
        </div>

        {error && <Alert type="error" className="mb-6">{error}</Alert>}

        {loading ? (
          <div className="grid place-items-center py-20 text-lagoon-600"><Spinner className="size-8" /></div>
        ) : trips.length === 0 ? (
          <div className="card border-dashed p-12 text-center">
            <Plane className="mx-auto size-10 text-ink-300" aria-hidden="true" />
            <h3 className="mt-4 text-2xl text-ink-900 dark:text-white">Nothing saved yet</h3>
            <p className="mt-2 text-sm text-ink-500">Make a plan, then press Save trip and it will show up here.</p>
            <Link to="/plan" className="btn-primary mt-6">Plan my first trip <ArrowRight className="size-4" /></Link>
          </div>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {trips.map((t) => (
              <li key={t.id} className="card group flex flex-col overflow-hidden">
                <Link to={`/trips/${t.id}`} className="relative block h-40 overflow-hidden">
                  <SmartImage src={t.destination?.image} alt={t.destinationName} className="size-full transition duration-500 group-hover:opacity-90" />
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
                    <button type="button" onClick={() => remove(t)} className="btn-ghost py-2 text-red-600 dark:text-red-400" aria-label={`Delete ${t.title}`}>
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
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

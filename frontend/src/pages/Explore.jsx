import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { PageHeader, Alert } from '../components/ui.jsx';
import DestinationCard, { DestinationCardSkeleton } from '../components/DestinationCard.jsx';
import { useDestinations } from '../hooks/useDestinations.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { CATEGORIES } from '../config/modules.js';

const AUDIENCES = [
  { value: 'children', label: 'Children' },
  { value: 'adults', label: 'Adults' },
  { value: 'both', label: 'Both' },
];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function Explore() {
  useDocumentTitle('Explore India');
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || '';
  const month = params.get('month') || '';
  const q = params.get('q') || '';
  const audience = params.get('audience') || '';
  const [text, setText] = useState(q);

  // Debounce typing into the ?q= search param.
  useEffect(() => {
    const id = setTimeout(() => setParam('q', text.trim()), 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const { destinations, loading, error } = useDestinations({ q, category, month, audience });

  function setParam(key, value) {
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true }
    );
  }

  const hasFilters = q || category || month || audience;

  return (
    <>
      <PageHeader eyebrow="Destinations" title="Where to next?" subtitle="Search by place, state or attraction, then filter by the kind of trip and the month you want to travel.">
        <div className="mt-6 flex max-w-xl items-center gap-2 border border-ink-900 bg-[#fffdf8] px-1 dark:border-ink-300 dark:bg-ink-900">
          <Search className="ml-2 size-5 text-ink-400" aria-hidden="true" />
          <label htmlFor="explore-search" className="sr-only">Search destinations</label>
          <input
            id="explore-search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={60}
            placeholder="Taj Mahal, Kerala, beaches…"
            className="w-full bg-transparent py-2.5 text-ink-900 placeholder:text-ink-400 focus:outline-none dark:text-white"
          />
        </div>
      </PageHeader>

      <div className="container-page py-10">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setParam('category', '')} className={`chip ${!category ? 'chip-active' : ''}`}>All</button>
          {CATEGORIES.map((c) => (
            <button key={c.value} type="button" onClick={() => setParam('category', c.value)} className={`chip ${category === c.value ? 'chip-active' : ''}`} aria-pressed={category === c.value}>
              {c.label}
            </button>
          ))}
          <label htmlFor="month" className="sr-only">Best month to visit</label>
          <select id="month" value={month} onChange={(e) => setParam('month', e.target.value)} className="input ml-auto w-auto py-1.5">
            <option value="">Any month</option>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>Great in {m}</option>)}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Who it suits">
          <span className="mr-1 text-sm text-ink-500">Who it suits:</span>
          {AUDIENCES.map((a) => (
            <button key={a.value} type="button" onClick={() => setParam('audience', audience === a.value ? '' : a.value)} className={`chip ${audience === a.value ? 'chip-active' : ''}`} aria-pressed={audience === a.value}>
              {a.label}
            </button>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between text-sm text-ink-500">
          <p>{loading ? 'Searching…' : `${destinations.length} destination${destinations.length === 1 ? '' : 's'}`}</p>
          {hasFilters && (
            <button type="button" onClick={() => { setText(''); setParams({}, { replace: true }); }} className="flex items-center gap-1 font-semibold text-lagoon-700 hover:underline dark:text-lagoon-300">
              <X className="size-4" /> Clear filters
            </button>
          )}
        </div>

        {error && <Alert type="error" className="mt-6">{error}</Alert>}

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {loading
            ? Array.from({ length: 8 }, (_, i) => <DestinationCardSkeleton key={i} />)
            : destinations.map((d) => <DestinationCard key={d.slug} destination={d} />)}
        </div>
        {!loading && !error && destinations.length === 0 && (
          <div className="card mt-6 border-dashed p-12 text-center text-ink-500">
            No destinations match these filters. Try another category or month.
          </div>
        )}
      </div>
    </>
  );
}

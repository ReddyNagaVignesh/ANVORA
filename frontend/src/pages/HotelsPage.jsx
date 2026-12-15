import { useMemo, useState } from 'react';
import { PageHeader } from '../components/ui.jsx';
import {
  DestinationSelect, useDestinationParam, usePlaces, FetchingPlaces, PlacesError, SourceNote, PlacesMap, PlaceRow, PlacesLayout,
} from '../components/guide.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { formatINR } from '../config/modules.js';

const TYPES = [
  ['all', 'All'],
  ['hotel', 'Hotels'],
  ['guest house', 'Guesthouses'],
  ['hostel', 'Hostels'],
  ['resort', 'Resorts'],
  ['apartment', 'Apartments'],
];
const COLORS = { hotel: '#2b3d63', 'guest house': '#bf5636', hostel: '#4d7c0f', resort: '#7c3aed', apartment: '#0891b2', motel: '#7f786d' };
const colorFor = (p) => COLORS[p.type] || '#7f786d';

/** Search links so people can see real, current prices on booking sites. */
const priceLinks = (p, city) => [
  ['Google', `https://www.google.com/travel/search?q=${encodeURIComponent(`${p.name} ${city}`)}`],
  ['Booking.com', `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(`${p.name}, ${city}`)}`],
];

export default function HotelsPage() {
  useDocumentTitle('Hotels and stays');
  const { slug, setSlug, destination, destinations } = useDestinationParam('udaipur');
  const { data, loading, error, retry } = usePlaces(slug, 'hotels');
  const [type, setType] = useState('all');
  const [focus, setFocus] = useState(null);

  const places = useMemo(() => (data?.places || []).filter((p) => type === 'all' || p.type === type), [data, type]);
  const counts = useMemo(() => Object.fromEntries(TYPES.map(([k]) => [k, (data?.places || []).filter((p) => k === 'all' || p.type === k).length])), [data]);
  const city = destination?.name || '';

  return (
    <>
      <PageHeader eyebrow="Hotels and stays" title={`Where to stay${city ? ` in ${city}` : ''}`} subtitle="Real places to stay, mapped by OpenStreetMap contributors, closest to the centre first. Check live prices on the booking sites linked under each one.">
        <div className="mt-6"><DestinationSelect value={slug} onChange={(s) => { setSlug(s); setFocus(null); setType('all'); }} destinations={destinations} /></div>
      </PageHeader>

      <div className="container-page py-10">
        {data?.nightlyEstimate && (
          <div className="mb-8 grid gap-4 border-y border-sand-300 py-5 sm:grid-cols-[1fr_auto_auto_auto] sm:items-baseline dark:border-ink-800" data-reveal>
            <p className="text-sm text-ink-600 dark:text-ink-300">
              What a double room usually costs a night in {city}, <span className="accent-italic">our estimate, not a quote</span>:
            </p>
            {[['budget', 'Budget'], ['standard', 'Mid-range'], ['luxury', 'Luxury']].map(([k, l]) => (
              <p key={k} className="text-center"><span className="block text-xs text-ink-500">{l}</span><span className="font-mono text-xl text-ink-900 dark:text-white">{formatINR(data.nightlyEstimate[k])}</span></p>
            ))}
          </div>
        )}

        {loading ? (
          <FetchingPlaces what="places to stay" where={city || 'this destination'} />
        ) : error ? (
          <PlacesError error={error} retry={retry} />
        ) : (
          <PlacesLayout
            list={
              <>
                <div className="flex flex-wrap gap-2">
                  {TYPES.filter(([k]) => k === 'all' || counts[k]).map(([k, label]) => (
                    <button key={k} type="button" onClick={() => setType(k)} className={`chip ${type === k ? 'chip-active' : ''}`} aria-pressed={type === k}>
                      {k !== 'all' && <span className="size-2 rounded-full" style={{ background: COLORS[k] }} />}
                      {label} <span className="font-mono text-xs opacity-70">{counts[k]}</span>
                    </button>
                  ))}
                </div>
                {places.length === 0 ? (
                  <p className="mt-6 text-ink-500">Nothing of this type is mapped within {data.radiusKm} km.</p>
                ) : (
                  <ul className="mt-4">
                    {places.map((p) => (
                      <PlaceRow key={p.id} place={p} onFocus={setFocus} active={focus === p.id}>
                        {(p.stars || p.rooms) && (
                          <p className="mt-1 text-sm text-ink-600 dark:text-ink-300">
                            {p.stars ? <span className="mr-3 text-marigold-600">{'★'.repeat(Math.round(p.stars))}</span> : null}
                            {p.rooms ? `${p.rooms} rooms` : null}
                          </p>
                        )}
                        <p className="mt-1 text-sm">
                          <span className="text-ink-500">Prices: </span>
                          {priceLinks(p, city).map(([label, href], i) => (
                            <span key={label}>{i > 0 && ' · '}<a href={href} target="_blank" rel="noreferrer" className="link-draw text-marigold-600 dark:text-marigold-300">{label}</a></span>
                          ))}
                        </p>
                      </PlaceRow>
                    ))}
                  </ul>
                )}
                <SourceNote data={data}>Within {data.radiusKm} km of the centre.</SourceNote>
              </>
            }
            map={<PlacesMap center={destination?.coordinates} places={places} focusId={focus} colorFor={colorFor} className="h-[460px] lg:h-[calc(100vh-8rem)]" />}
          />
        )}
      </div>
    </>
  );
}

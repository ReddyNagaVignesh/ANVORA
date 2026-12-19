import { useMemo, useState } from 'react';
import { PageHeader } from '../components/ui.jsx';
import {
  DestinationSelect, useDestinationParam, usePlaces, FetchingPlaces, PlacesError, SourceNote, PlacesMap, PlaceRow, PlacesLayout,
} from '../components/guide.jsx';
import { Marquee } from '../components/motion.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

const TYPES = [['all', 'Everything'], ['restaurant', 'Restaurants'], ['cafe', 'Cafés'], ['fast food', 'Quick bites'], ['ice cream', 'Sweet and ice cream']];
const COLORS = { restaurant: '#a1442a', cafe: '#2b3d63', 'fast food': '#d4704f', 'ice cream': '#db2777', 'food court': '#7f786d' };
const colorFor = (p) => COLORS[p.type] || '#7f786d';

export default function FoodPage() {
  const { slug, setSlug, destination, destinations } = useDestinationParam('amritsar');
  useDocumentTitle(destination ? `What to eat in ${destination.name}` : 'Food explorer');
  const { data, loading, error, retry } = usePlaces(slug, 'food');
  const [type, setType] = useState('all');
  const [veg, setVeg] = useState(false);
  const [focus, setFocus] = useState(null);

  const places = useMemo(
    () => (data?.places || []).filter((p) => (type === 'all' || p.type === type) && (!veg || p.diet.includes('vegetarian') || p.diet.includes('vegan'))),
    [data, type, veg]
  );
  const vegCount = (data?.places || []).filter((p) => p.diet.includes('vegetarian') || p.diet.includes('vegan')).length;
  const dishes = destination?.foods || data?.signatureDishes || [];
  const city = destination?.name || '';

  return (
    <>
      <PageHeader eyebrow="Food explorer" title={`What to eat${city ? ` in ${city}` : ''}`} subtitle="The dishes a place is known for, then real restaurants and cafés near the centre where you can find something good.">
        <div className="mt-6"><DestinationSelect value={slug} onChange={(s) => { setSlug(s); setFocus(null); setType('all'); setVeg(false); }} destinations={destinations} /></div>
      </PageHeader>

      {dishes.length > 0 && (
        <section className="border-b border-sand-300 py-6 dark:border-ink-800" aria-label={`Dishes ${city} is known for`}>
          <Marquee speed={35}>
            {dishes.concat(dishes).map((dish, i) => (
              <span key={i} className={`px-6 font-display text-4xl whitespace-nowrap sm:text-5xl ${i % 2 ? 'italic text-marigold-600 dark:text-marigold-300' : 'text-ink-900 dark:text-white'}`}>
                {dish} <span className="text-xl text-marigold-500" aria-hidden="true">✦</span>
              </span>
            ))}
          </Marquee>
        </section>
      )}

      <div className="container-page py-10">
        {dishes.length > 0 && (
          <div className="mb-10" data-reveal>
            <h2 className="text-3xl text-ink-900 dark:text-white">Don’t leave {city} without trying</h2>
            <ol className="mt-4 grid gap-x-8 sm:grid-cols-2">
              {dishes.map((d, i) => (
                <li key={d} className="flex items-baseline gap-4 border-b border-sand-300 py-3 dark:border-ink-800">
                  <span className="numeral text-2xl text-marigold-600 dark:text-marigold-300">{i + 1}</span>
                  <span className="font-display text-xl text-ink-900 dark:text-white">{d}</span>
                  <a href={`https://www.google.com/maps/search/${encodeURIComponent(`${d} ${city}`)}`} target="_blank" rel="noreferrer" className="nudge ml-auto text-sm text-ink-500 hover:text-marigold-600">
                    where to find it <span className="arrow">→</span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        )}

        {loading ? (
          <FetchingPlaces what="places to eat" where={city || 'this destination'} />
        ) : error ? (
          <PlacesError error={error} retry={retry} />
        ) : (
          <PlacesLayout
            list={
              <>
                <div className="flex flex-wrap items-center gap-2">
                  {TYPES.map(([k, label]) => (
                    <button key={k} type="button" onClick={() => setType(k)} className={`chip ${type === k ? 'chip-active' : ''}`} aria-pressed={type === k}>{label}</button>
                  ))}
                  {vegCount > 0 && (
                    <label className="ml-auto flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={veg} onChange={(e) => setVeg(e.target.checked)} className="accent-emerald-700" />
                      Marked vegetarian <span className="font-mono text-xs text-ink-400">{vegCount}</span>
                    </label>
                  )}
                </div>
                {places.length === 0 ? (
                  <p className="mt-6 text-ink-500">Nothing matching is mapped within {data.radiusKm} km.</p>
                ) : (
                  <ul className="mt-4">
                    {places.map((p) => (
                      <PlaceRow key={p.id} place={p} onFocus={setFocus} active={focus === p.id}>
                        {p.diet.length > 0 && (
                          <p className="mt-1 flex gap-2">
                            {p.diet.map((d) => (
                              <span key={d} className="border border-emerald-700 px-1.5 font-mono text-[11px] text-emerald-800 capitalize dark:border-emerald-400 dark:text-emerald-300">{d.replace('_', ' ')}</span>
                            ))}
                          </p>
                        )}
                      </PlaceRow>
                    ))}
                  </ul>
                )}
                <SourceNote data={data}>Within {data.radiusKm} km of the centre. Cuisine and vegetarian labels are as mapped; ask when in doubt.</SourceNote>
              </>
            }
            map={<PlacesMap center={destination?.coordinates} places={places} focusId={focus} colorFor={colorFor} className="h-[460px] lg:h-[calc(100vh-8rem)]" />}
          />
        )}
      </div>
    </>
  );
}

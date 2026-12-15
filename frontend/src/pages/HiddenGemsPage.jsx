import { useMemo, useState } from 'react';
import { PageHeader } from '../components/ui.jsx';
import {
  DestinationSelect, useDestinationParam, usePlaces, FetchingPlaces, PlacesError, SourceNote, PlacesMap, PlaceRow, PlacesLayout,
} from '../components/guide.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

// Group the raw OpenStreetMap types into a few kinds people care about.
const GROUPS = {
  views: { label: 'Viewpoints and peaks', color: '#2b3d63', types: ['viewpoint', 'peak'] },
  water: { label: 'Waterfalls, lakes and springs', color: '#0891b2', types: ['waterfall', 'lake', 'spring', 'hot spring', 'beach'] },
  history: { label: 'Ruins, forts and monuments', color: '#a1442a', types: ['ruins', 'archaeological site', 'fort', 'castle', 'monument', 'memorial', 'city gate'] },
  green: { label: 'Gardens and nature', color: '#4d7c0f', types: ['park', 'garden', 'nature reserve', 'picnic site'] },
  other: { label: 'Other spots', color: '#7f786d', types: ['attraction', 'cave entrance'] },
};
const groupOf = (type) => Object.keys(GROUPS).find((g) => GROUPS[g].types.includes(type)) || 'other';
const colorFor = (p) => GROUPS[groupOf(p.type)].color;

export default function HiddenGemsPage() {
  useDocumentTitle('Hidden gems');
  const { slug, setSlug, destination, destinations } = useDestinationParam('hampi');
  const { data, loading, error, retry } = usePlaces(slug, 'gems');
  const [group, setGroup] = useState('all');
  const [focus, setFocus] = useState(null);

  const all = useMemo(() => data?.places || [], [data]);
  const places = useMemo(() => all.filter((p) => group === 'all' || groupOf(p.type) === group), [all, group]);
  const counts = useMemo(() => Object.fromEntries(Object.keys(GROUPS).map((g) => [g, all.filter((p) => groupOf(p.type) === g).length])), [all]);
  const city = destination?.name || '';

  return (
    <>
      <PageHeader eyebrow="Hidden gems" title={`Quieter corners${city ? ` around ${city}` : ''}`} subtitle="Real viewpoints, waterfalls, ruins and gardens within 20 km that locals have mapped, but that don’t make the usual top-ten lists.">
        <div className="mt-6"><DestinationSelect value={slug} onChange={(s) => { setSlug(s); setFocus(null); setGroup('all'); }} destinations={destinations} /></div>
      </PageHeader>

      <div className="container-page py-10">
        {loading ? (
          <FetchingPlaces what="lesser-known places" where={city || 'this area'} />
        ) : error ? (
          <PlacesError error={error} retry={retry} />
        ) : (
          <PlacesLayout
            list={
              <>
                <p className="drop-cap mb-6 text-ink-600 dark:text-ink-300">
                  {data.method} Some are tiny, some need a local guide or a rough road. Check access and timings before you set off.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setGroup('all')} className={`chip ${group === 'all' ? 'chip-active' : ''}`}>All <span className="font-mono text-xs opacity-70">{all.length}</span></button>
                  {Object.entries(GROUPS).filter(([g]) => counts[g]).map(([g, info]) => (
                    <button key={g} type="button" onClick={() => setGroup(g)} className={`chip ${group === g ? 'chip-active' : ''}`} aria-pressed={group === g}>
                      <span className="size-2 rounded-full" style={{ background: info.color }} />{info.label} <span className="font-mono text-xs opacity-70">{counts[g]}</span>
                    </button>
                  ))}
                </div>
                {places.length === 0 ? (
                  <p className="mt-6 text-ink-500">Nothing like that is mapped around {city} yet.</p>
                ) : (
                  <ul className="mt-4">
                    {places.map((p) => (
                      <PlaceRow key={p.id} place={p} onFocus={setFocus} active={focus === p.id}>
                        {p.description && <p className="mt-1 font-display text-ink-600 italic dark:text-ink-300">{p.description}</p>}
                      </PlaceRow>
                    ))}
                  </ul>
                )}
                <SourceNote data={data}>Within {data.radiusKm} km.</SourceNote>
              </>
            }
            map={<PlacesMap center={destination?.coordinates} places={places} focusId={focus} colorFor={colorFor} className="h-[460px] lg:h-[calc(100vh-8rem)]" />}
          />
        )}
      </div>
    </>
  );
}

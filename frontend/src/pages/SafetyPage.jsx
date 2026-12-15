import { useEffect, useMemo, useState } from 'react';
import { Phone } from 'lucide-react';
import { PageHeader, Alert } from '../components/ui.jsx';
import {
  DestinationSelect, useDestinationParam, usePlaces, FetchingPlaces, PlacesError, SourceNote, PlacesMap, PlaceRow, PlacesLayout,
} from '../components/guide.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';

const GROUPS = { emergency: 'Emergency', travel: 'While travelling', people: 'Women, children and elders', other: 'Fraud and disasters' };
const KINDS = [
  ['hospital', 'Hospitals', '#be123c'],
  ['clinic', 'Clinics', '#db2777'],
  ['police', 'Police', '#2b3d63'],
  ['pharmacy', 'Pharmacies', '#15803d'],
  ['fire station', 'Fire stations', '#c2410c'],
];
const colorFor = (p) => KINDS.find(([k]) => k === p.type)?.[2] || '#7f786d';

export default function SafetyPage() {
  useDocumentTitle('Travel safety');
  const { slug, setSlug, destination, destinations } = useDestinationParam('delhi');
  const [info, setInfo] = useState(null);
  const [infoError, setInfoError] = useState('');
  const { data, loading, error, retry } = usePlaces(slug, 'safety');
  const [kind, setKind] = useState('hospital');
  const [focus, setFocus] = useState(null);

  useEffect(() => {
    api.safety(slug).then(setInfo).catch((e) => setInfoError(e.message));
  }, [slug]);

  const places = useMemo(() => (data?.places || []).filter((p) => p.type === kind), [data, kind]);
  const counts = useMemo(() => Object.fromEntries(KINDS.map(([k]) => [k, (data?.places || []).filter((p) => p.type === k).length])), [data]);
  const city = destination?.name || '';

  return (
    <>
      <PageHeader eyebrow="Travel safety" title="Numbers to know, places nearby" subtitle="India’s official helplines work everywhere. Below them, real hospitals, police stations and pharmacies close to where you’ll be.">
        <a href="tel:112" className="mt-6 inline-flex items-center gap-4 border-2 border-red-700 bg-red-700 px-5 py-3 text-white transition-colors hover:bg-red-800 dark:border-red-500 dark:bg-red-600">
          <Phone className="size-6" aria-hidden="true" />
          <span><span className="block font-mono text-3xl leading-none">112</span><span className="text-sm">Police, fire and ambulance, anywhere in India</span></span>
        </a>
      </PageHeader>

      <div className="container-page py-10">
        {infoError && <Alert type="error">{infoError}</Alert>}
        {info && (
          <section>
            <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
              {Object.entries(GROUPS).map(([g, label]) => (
                <div key={g} data-reveal>
                  <h2 className="border-b border-ink-900 pb-1 text-2xl text-ink-900 dark:border-ink-300 dark:text-white">{label}</h2>
                  <ul>
                    {info.helplines.filter((h) => h.group === g).map((h) => (
                      <li key={h.number} className="group grid grid-cols-[5.5rem_1fr] items-baseline gap-3 border-b border-sand-300 py-2.5 dark:border-ink-800">
                        <a href={`tel:${h.number}`} className="font-mono text-2xl text-marigold-600 group-hover:underline dark:text-marigold-300">{h.number}</a>
                        <span><span className="font-medium text-ink-900 dark:text-white">{h.name}</span><span className="block text-sm text-ink-500">{h.detail}</span></span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="mt-14 grid gap-10 lg:grid-cols-[1.2fr_1fr]">
              <div data-reveal>
                <h2 className="text-3xl text-ink-900 dark:text-white">Good habits</h2>
                <ol className="mt-4 space-y-3">
                  {info.tips.map((tip, i) => (
                    <li key={tip} className="flex gap-4"><span className="numeral text-2xl text-marigold-600 dark:text-marigold-300">{i + 1}</span><span className="text-ink-700 dark:text-ink-200">{tip}</span></li>
                  ))}
                </ol>
              </div>
              <div data-reveal data-delay="120">
                <DestinationSelect value={slug} onChange={(s) => { setSlug(s); setFocus(null); }} destinations={destinations} label="Your destination" />
                {info.localNote ? (
                  <div className="mt-4 border-2 border-marigold-500 p-5">
                    <p className="eyebrow">Specific to {city}</p>
                    <p className="mt-1 text-ink-800 dark:text-ink-100">{info.localNote}</p>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-ink-500">No special cautions for {city} beyond the usual good habits.</p>
                )}
              </div>
            </div>
          </section>
        )}

        <section className="mt-16">
          <div className="h-px bg-ink-900/80 dark:bg-ink-300/60" data-reveal="rule" />
          <h2 className="mt-4 text-3xl text-ink-900 dark:text-white">Near the centre of {city}</h2>
          <div className="mt-6">
            {loading ? (
              <FetchingPlaces what="hospitals and police stations" where={city || 'this destination'} />
            ) : error ? (
              <PlacesError error={error} retry={retry} />
            ) : (
              <PlacesLayout
                list={
                  <>
                    <div className="flex flex-wrap gap-2">
                      {KINDS.filter(([k]) => counts[k]).map(([k, label, color]) => (
                        <button key={k} type="button" onClick={() => { setKind(k); setFocus(null); }} className={`chip ${kind === k ? 'chip-active' : ''}`} aria-pressed={kind === k}>
                          <span className="size-2 rounded-full" style={{ background: color }} />{label} <span className="font-mono text-xs opacity-70">{counts[k]}</span>
                        </button>
                      ))}
                    </div>
                    <ul className="mt-4">
                      {places.map((p) => (
                        <PlaceRow key={p.id} place={p} onFocus={setFocus} active={focus === p.id}>
                          {p.emergency && <p className="mt-1 text-sm font-medium text-red-700 dark:text-red-400">Has an emergency department</p>}
                        </PlaceRow>
                      ))}
                    </ul>
                    {places.length === 0 && <p className="mt-6 text-ink-500">None mapped within {data.radiusKm} km.</p>}
                    <SourceNote data={data}>Within {data.radiusKm} km. In an emergency call 112 first.</SourceNote>
                  </>
                }
                map={<PlacesMap center={destination?.coordinates} places={places} focusId={focus} colorFor={colorFor} className="h-[460px]" />}
              />
            )}
          </div>
        </section>
      </div>
    </>
  );
}

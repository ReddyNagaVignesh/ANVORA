// Shared pieces for the destination guide pages (hotels, food, hidden gems, weather, safety, phrases).
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Phone, Globe, Clock, ExternalLink } from 'lucide-react';
import { api } from '../services/api.js';
import { useDestinations } from '../hooks/useDestinations.js';
import { Alert, Spinner } from './ui.jsx';

/** The selected destination, kept in ?destination= so links and reloads keep it. */
export function useDestinationParam(fallback = 'jaipur') {
  const [params, setParams] = useSearchParams();
  const { destinations, loading } = useDestinations();
  const slug = params.get('destination') || fallback;
  const destination = destinations.find((d) => d.slug === slug) || null;
  const setSlug = (s) => setParams((p) => { const n = new URLSearchParams(p); n.set('destination', s); return n; }, { replace: true });
  return { slug, setSlug, destination, destinations, loading };
}

export function DestinationSelect({ value, onChange, destinations, label = 'Destination', className = '' }) {
  return (
    <label className={`flex flex-col items-start gap-1 ${className}`}>
      <span className="label mb-0">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="input w-auto max-w-full min-w-64 font-display text-lg">
        {destinations.map((d) => (
          <option key={d.slug} value={d.slug}>{d.name}, {d.state}</option>
        ))}
      </select>
    </label>
  );
}

// When the public map servers are busy, the page waits and asks again by itself instead of showing an error.
const RETRY_DELAYS_MS = [4_000, 10_000, 20_000, 30_000];
const isBusy = (e) => [0, 502, 503, 504].includes(e?.status);

/** Loads a kind of real place (hotels, food, gems, safety) near a destination from the backend. */
export function usePlaces(slug, kind) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!slug) return undefined;
    const ctrl = new AbortController();
    let timer;
    let tries = 0;
    setState({ data: null, loading: true, error: '' });
    const load = () =>
      api.guide
        .places(slug, kind, ctrl.signal)
        .then((data) => setState({ data, loading: false, error: '' }))
        .catch((e) => {
          if (e.name === 'AbortError') return;
          if (isBusy(e) && tries < RETRY_DELAYS_MS.length) {
            timer = setTimeout(load, RETRY_DELAYS_MS[tries++]);
            return;
          }
          const error = isBusy(e)
            ? 'OpenStreetMap, where this list comes from, is very busy right now. Please try again in a few minutes.'
            : e.message;
          setState({ data: null, loading: false, error });
        });
    load();
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [slug, kind, attempt]);
  return { ...state, retry: () => setAttempt((a) => a + 1) };
}

/** Loading panel that explains the first OpenStreetMap lookup can be slow. */
export function FetchingPlaces({ what, where }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(id);
  }, []);
  return (
    <div className="card grid min-h-64 place-items-center p-8 text-center">
      <div>
        <Spinner className="mx-auto size-7 text-marigold-500" />
        <p className="mt-4 font-display text-2xl text-ink-900 dark:text-white">Looking up {what} in {where}…</p>
        <p className="mt-2 max-w-md text-sm text-ink-500 dark:text-ink-400">
          {slow
            ? 'The first lookup for a place asks OpenStreetMap directly and can take a minute or two when its servers are busy. After that it is saved and loads instantly.'
            : 'Asking OpenStreetMap.'}
        </p>
      </div>
    </div>
  );
}

export function PlacesError({ error, retry }) {
  return (
    <Alert type="error">
      {error}{' '}
      <button type="button" onClick={retry} className="font-medium underline">Try again</button>
    </Alert>
  );
}

const fmtAge = (iso) => {
  const days = Math.floor((Date.now() - new Date(iso)) / 86_400_000);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
};

export function SourceNote({ data, children }) {
  return (
    <p className="mt-4 text-xs text-ink-400">
      {children} {data?.attribution}. Looked up {data?.fetchedAt ? fmtAge(data.fetchedAt) : ''}
      {data?.stale ? ' (OpenStreetMap was unreachable, so this is the last saved copy)' : ''}.
    </p>
  );
}

/** Small Leaflet map of places, with the destination centre marked. Clicking a list item can focus a marker. */
const DEFAULT_COLOR = () => '#bf5636';

export function PlacesMap({ center, places, focusId, className = 'h-[420px]', colorFor = DEFAULT_COLOR }) {
  const ref = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const markers = useRef({});

  useEffect(() => {
    if (!ref.current) return undefined;
    const map = L.map(ref.current, { scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !center) return;
    layer.clearLayers();
    markers.current = {};
    L.circleMarker([center.lat, center.lng], { radius: 6, color: '#1a1815', weight: 2, fillColor: '#f6f1e7', fillOpacity: 1 })
      .bindTooltip('Town centre')
      .addTo(layer);
    const pts = [[center.lat, center.lng]];
    for (const p of places) {
      const m = L.circleMarker([p.lat, p.lng], { radius: 7, color: '#fff', weight: 2, fillColor: colorFor(p), fillOpacity: 0.95 })
        .bindTooltip(p.name)
        .bindPopup(() => {
          const box = document.createElement('div');
          const strong = document.createElement('strong');
          strong.textContent = p.name;
          const meta = document.createElement('div');
          meta.textContent = `${p.type} · ${p.distanceKm} km away`;
          box.append(strong, meta);
          return box;
        });
      m.addTo(layer);
      markers.current[p.id] = m;
      pts.push([p.lat, p.lng]);
    }
    if (pts.length > 1) map.fitBounds(pts, { padding: [30, 30], maxZoom: 15 });
    else map.setView([center.lat, center.lng], 13);
  }, [center, places, colorFor]);

  useEffect(() => {
    const m = focusId && markers.current[focusId];
    if (m && mapRef.current) {
      mapRef.current.flyTo(m.getLatLng(), 16, { duration: 0.8 });
      m.openPopup();
    }
  }, [focusId]);

  return <div ref={ref} className={`isolate w-full rounded-sm border border-sand-300 dark:border-ink-700 ${className}`} role="region" aria-label="Map of places" />;
}

/** One place, as a list row: name, type, distance, contact details and links. */
export function PlaceRow({ place: p, onFocus, active, children }) {
  return (
    <li className={`group border-b border-sand-300 py-4 transition-colors dark:border-ink-800 ${active ? 'bg-sand-100 dark:bg-ink-800/50' : ''}`}>
      <div className="flex items-baseline justify-between gap-3">
        <button type="button" onClick={() => onFocus?.(p.id)} className="text-left">
          <span className="font-display text-xl text-ink-900 dark:text-white"><span className="link-draw">{p.name}</span></span>
          {p.localName && <span className="ml-2 text-sm text-ink-400">{p.localName}</span>}
        </button>
        <span className="shrink-0 font-mono text-xs text-ink-500">{p.distanceKm} km</span>
      </div>
      <p className="small-caps mt-0.5 text-xs text-ink-500">{p.type}{p.cuisine?.length ? ` · ${p.cuisine.slice(0, 3).join(', ')}` : ''}</p>
      {children}
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-600 dark:text-ink-300">
        {p.address && <span className="flex items-center gap-1"><MapPin className="size-3.5" aria-hidden="true" />{p.address}</span>}
        {p.phone && <a href={`tel:${p.phone.split(/[;,]/)[0].replace(/\s/g, '')}`} className="flex items-center gap-1 hover:text-marigold-600"><Phone className="size-3.5" aria-hidden="true" />{p.phone.split(/[;,]/)[0]}</a>}
        {p.openingHours && <span className="flex items-center gap-1"><Clock className="size-3.5" aria-hidden="true" />{p.openingHours}</span>}
        {p.website && <a href={p.website} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-marigold-600"><Globe className="size-3.5" aria-hidden="true" />Website</a>}
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-marigold-600">
          <ExternalLink className="size-3.5" aria-hidden="true" />Directions
        </a>
      </div>
    </li>
  );
}

/** Two-column layout: list on the left, sticky map on the right. */
export function PlacesLayout({ list, map }) {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_minmax(0,1.1fr)]">
      <div className="min-w-0">{list}</div>
      <div className="lg:sticky lg:top-24 lg:self-start">{map}</div>
    </div>
  );
}

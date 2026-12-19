import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Home, Maximize2, MapPin, LocateFixed, LocateOff } from 'lucide-react';
import { PageHeader, Alert, Spinner } from '../components/ui.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';
import { CATEGORIES } from '../config/modules.js';

// One marker colour per main category (a place takes the colour of its first category).
const CATEGORY_COLORS = {
  heritage: '#b45309',
  beach: '#0891b2',
  mountain: '#4d7c0f',
  spiritual: '#c2410c',
  nature: '#15803d',
  adventure: '#7c3aed',
  city: '#475569',
  food: '#be123c',
  nightlife: '#db2777',
};
const colorFor = (categories = []) => CATEGORY_COLORS[categories[0]] || '#0f766e';
const INDIA_BOUNDS = [[6.5, 68], [35.5, 97.5]];

/** Straight-line distance in km. */
function kmBetween(lat1, lng1, lat2, lng2) {
  const r = (d) => (d * Math.PI) / 180;
  const h = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

const LOCATION_ERRORS = {
  1: 'Location is turned off for this site. Allow it in your browser’s site settings, then try again.',
  2: 'Your device couldn’t find your location just now. Check that location is on, then try again.',
  3: 'Finding your location took too long. Please try again.',
};

/** Builds popup content with DOM APIs (no HTML strings), so place data can never inject markup. */
function popupContent(p, onPlan) {
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const box = el('div', 'atp-popup');
  if (p.image) {
    const img = el('img');
    img.src = p.image.replace('w=1200', 'w=400').replace('width=1200', 'width=400');
    img.alt = '';
    img.loading = 'lazy';
    box.append(img);
  }
  box.append(el('strong', null, p.name), el('span', 'atp-popup-meta', p.state));
  if (p.tagline) box.append(el('p', null, p.tagline));
  const btn = el('button', 'atp-popup-btn', `Plan a ${p.idealDays || 2}-day trip →`);
  btn.type = 'button';
  btn.addEventListener('click', () => onPlan(p.slug));
  box.append(btn);
  return box;
}

export default function MapPage() {
  useDocumentTitle('Interactive Travel Map');
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const markersRef = useRef({});

  const [config, setConfig] = useState(null);
  const [places, setPlaces] = useState([]);
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Your own position: read by the browser after you allow it, kept on this device, never sent to our server.
  const youRef = useRef(null);
  const watchRef = useRef(null);
  const [you, setYou] = useState({ status: 'off', message: '', lat: null, lng: null, accuracy: null });

  useEffect(() => {
    api.map.config().then((d) => setConfig(d.map)).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    api.map
      .places({ category }, ctrl.signal)
      .then((d) => {
        setPlaces(d.features);
        setError('');
      })
      .catch((e) => e.name !== 'AbortError' && setError(e.message))
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
  }, [category]);

  // Create the Leaflet map once the tile settings arrive; remove it on unmount.
  useEffect(() => {
    if (!config || !containerRef.current) return;
    const map = L.map(containerRef.current, { zoomControl: true, minZoom: 4, maxZoom: config.maxZoom });
    L.tileLayer(config.tileUrl, { attribution: config.attribution, maxZoom: config.maxZoom }).addTo(map);
    map.fitBounds(INDIA_BOUNDS);

    const { home } = config;
    L.marker([home.lat, home.lng], {
      icon: L.divIcon({ className: 'atp-home-pin', html: '<span></span>', iconSize: [22, 22], iconAnchor: [11, 11] }),
      title: home.label,
      keyboard: true,
    })
      .bindTooltip(home.label, { direction: 'top', offset: [0, -10] })
      .addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    youRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      youRef.current = null;
    };
  }, [config]);

  // Redraw destination markers whenever the filtered places change.
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();
    markersRef.current = {};
    for (const f of places) {
      const [lng, lat] = f.geometry.coordinates;
      const p = f.properties;
      const color = colorFor(p.categories);
      const marker = L.circleMarker([lat, lng], { radius: 9, color: '#fff', weight: 2, fillColor: color, fillOpacity: 0.95 })
        .bindTooltip(p.name, { direction: 'top', offset: [0, -8] })
        .bindPopup(() => popupContent(p, (slug) => navigate(`/plan?destination=${slug}`)), { maxWidth: 240 });
      marker.addTo(layer);
      markersRef.current[p.slug] = marker;
    }
  }, [places, config, navigate]);

  // Stop following your location when you leave the page.
  useEffect(() => () => {
    if (watchRef.current != null) navigator.geolocation?.clearWatch(watchRef.current);
  }, []);

  // Draw the blue dot and its accuracy circle whenever your position changes.
  useEffect(() => {
    const layer = youRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (you.lat == null) return;
    L.circle([you.lat, you.lng], { radius: you.accuracy || 0, color: '#2563eb', weight: 1, fillColor: '#3b82f6', fillOpacity: 0.12, interactive: false }).addTo(layer);
    L.circleMarker([you.lat, you.lng], { radius: 8, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 })
      .bindTooltip('You are here', { direction: 'top', offset: [0, -8] })
      .addTo(layer);
  }, [you.lat, you.lng, you.accuracy, config]);

  const stopLocating = () => {
    if (watchRef.current != null) navigator.geolocation?.clearWatch(watchRef.current);
    watchRef.current = null;
    setYou({ status: 'off', message: '', lat: null, lng: null, accuracy: null });
  };

  const locateMe = () => {
    if (!navigator.geolocation || !window.isSecureContext) {
      setYou((y) => ({ ...y, status: 'error', message: 'This browser can’t share your location with the map.' }));
      return;
    }
    if (watchRef.current != null) navigator.geolocation.clearWatch(watchRef.current);
    setYou((y) => ({ ...y, status: 'finding', message: '' }));
    let first = true;
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude: lat, longitude: lng, accuracy } = pos.coords;
        setYou({ status: 'on', message: '', lat, lng, accuracy });
        if (first) {
          first = false;
          mapRef.current?.flyTo([lat, lng], accuracy > 5000 ? 10 : 14, { duration: 1.2 });
        }
      },
      (err) => {
        if (watchRef.current != null) navigator.geolocation.clearWatch(watchRef.current);
        watchRef.current = null;
        setYou({ status: 'error', message: LOCATION_ERRORS[err.code] || 'Your location isn’t available right now.', lat: null, lng: null, accuracy: null });
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 }
    );
  };

  const recenter = () => you.lat != null && mapRef.current?.flyTo([you.lat, you.lng], Math.max(mapRef.current.getZoom(), 14), { duration: 1 });

  // The closest guide destination to you, among the places on the map.
  let nearest = null;
  if (you.lat != null) {
    for (const f of places) {
      const [lng, lat] = f.geometry.coordinates;
      const km = kmBetween(you.lat, you.lng, lat, lng);
      if (!nearest || km < nearest.km) nearest = { f, km };
    }
  }

  const flyHome = () => {
    const { home } = config;
    mapRef.current?.flyTo([home.lat, home.lng], home.zoom, { duration: 1.5 });
  };
  const showIndia = () => mapRef.current?.flyToBounds(INDIA_BOUNDS, { duration: 1 });
  const focusPlace = (f) => {
    const [lng, lat] = f.geometry.coordinates;
    mapRef.current?.flyTo([lat, lng], 11, { duration: 1.2 });
    markersRef.current[f.properties.slug]?.openPopup();
  };

  return (
    <>
      <PageHeader
        eyebrow="Map"
        title="Everything we cover, on one map"
        subtitle="Dots are coloured by the kind of trip. Click one for details, or start a plan from there."
      />

      <div className="container-page py-8">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setCategory('')} className={`chip ${!category ? 'chip-active' : ''}`} aria-pressed={!category}>All</button>
          {CATEGORIES.map((c) => (
            <button key={c.value} type="button" onClick={() => setCategory(c.value)} className={`chip ${category === c.value ? 'chip-active' : ''}`} aria-pressed={category === c.value}>
              <span className="mr-1.5 inline-block size-2.5 rounded-full" style={{ background: CATEGORY_COLORS[c.value] }} aria-hidden="true" />
              {c.label}
            </button>
          ))}
        </div>

        {error && <Alert type="error" className="mt-6">{error}</Alert>}
        {you.status === 'error' && <Alert type="warning" className="mt-6">{you.message}</Alert>}
        {you.status === 'on' && (
          <Alert type="info" className="mt-6">
            The blue dot is you{you.accuracy ? `, accurate to about ${you.accuracy >= 1000 ? `${(you.accuracy / 1000).toFixed(1)} km` : `${Math.round(you.accuracy)} m`}` : ''}. It moves as you move.
            {nearest && (
              <>
                {' '}The closest place on our map is{' '}
                <button type="button" onClick={() => focusPlace(nearest.f)} className="link-draw font-medium">{nearest.f.properties.name}</button>
                , about {nearest.km < 10 ? nearest.km.toFixed(1) : Math.round(nearest.km)} km away in a straight line.
              </>
            )}
            {' '}Your location stays on this device and isn’t sent to ANVORA.
          </Alert>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
          <div className="card relative isolate overflow-hidden p-0">
            <div ref={containerRef} className="h-[65vh] min-h-[420px] w-full" role="region" aria-label="Map of destinations in India" />
            {config && (
              <div className="absolute top-3 right-3 z-[1000] flex flex-col gap-2">
                <button type="button" onClick={flyHome} className="btn-primary px-3 py-2 text-sm shadow-lift" title={`Go to ${config.home.label}`}>
                  <Home className="size-4" /> {config.home.label.split(',')[0]}
                </button>
                <button type="button" onClick={showIndia} className="btn-outline bg-white px-3 py-2 text-sm shadow-lift dark:bg-ink-900">
                  <Maximize2 className="size-4" /> All India
                </button>
                {you.status === 'on' || you.status === 'finding' ? (
                  <>
                    <button type="button" onClick={recenter} disabled={you.status !== 'on'} className="btn-outline bg-white px-3 py-2 text-sm shadow-lift dark:bg-ink-900">
                      <LocateFixed className="size-4" /> {you.status === 'on' ? 'Where I am' : 'Finding you…'}
                    </button>
                    <button type="button" onClick={stopLocating} className="btn-outline bg-white px-3 py-2 text-sm shadow-lift dark:bg-ink-900">
                      <LocateOff className="size-4" /> Stop
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={locateMe} className="btn-outline bg-white px-3 py-2 text-sm shadow-lift dark:bg-ink-900">
                    <LocateFixed className="size-4" /> Show my location
                  </button>
                )}
              </div>
            )}
            {(loading || !config) && !error && (
              <div className="absolute inset-0 z-[1000] grid place-items-center bg-white/60 dark:bg-ink-950/60">
                <Spinner className="size-8 text-lagoon-600" />
              </div>
            )}
          </div>

          <aside className="card max-h-[65vh] overflow-y-auto p-2">
            <p className="px-3 pt-2 pb-1 text-sm font-semibold text-ink-500">
              {loading ? 'Loading…' : `${places.length} destination${places.length === 1 ? '' : 's'}`}
            </p>
            <ul>
              {places.map((f) => {
                const p = f.properties;
                return (
                  <li key={p.slug}>
                    <button type="button" onClick={() => focusPlace(f)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-sand-100 dark:hover:bg-ink-800">
                      <MapPin className="size-5 shrink-0" style={{ color: colorFor(p.categories) }} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-ink-900 dark:text-white">{p.name}</span>
                        <span className="block truncate text-xs text-ink-500">{p.state}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>
        </div>
        <p className="mt-3 text-xs text-ink-400">Map data © OpenStreetMap contributors. Locations are approximate city centres.</p>
      </div>
    </>
  );
}

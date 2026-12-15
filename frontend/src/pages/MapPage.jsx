import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Home, Maximize2, MapPin, Star } from 'lucide-react';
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
    img.src = p.image.replace('w=1200', 'w=400');
    img.alt = '';
    img.loading = 'lazy';
    box.append(img);
  }
  box.append(el('strong', null, p.name), el('span', 'atp-popup-meta', `${p.state} · ★ ${p.rating ?? '–'}`));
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
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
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
                      <span className="flex items-center gap-0.5 text-xs font-semibold text-ink-500">
                        <Star className="size-3.5 fill-marigold-400 text-marigold-400" aria-hidden="true" /> {p.rating}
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

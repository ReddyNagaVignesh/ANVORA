import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Plane } from 'lucide-react';
import { Field, Alert, Spinner } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import SmartImage from '../components/SmartImage.jsx';
import { PINS, TOUR } from './loginMapData.js';

const EMAIL_RX = /^\S+@\S+\.\S+$/;

export function validateAuth(mode, f) {
  const e = {};
  if (mode === 'register') {
    if (f.name.trim().length < 2) e.name = 'Enter your name (at least 2 characters).';
    else if (f.name.trim().length > 60) e.name = 'Name must be 60 characters or fewer.';
  }
  if (!EMAIL_RX.test(f.email.trim())) e.email = 'Enter a valid email address.';
  if (!f.password) e.password = 'Enter your password.';
  else if (mode === 'register') {
    if (f.password.length < 8) e.password = 'Password must be at least 8 characters.';
    else if (!/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = 'Use at least one letter and one number.';
    if (f.confirm !== f.password) e.confirm = 'Passwords do not match.';
  }
  return e;
}

// The map: an equirectangular plot of India, 68–95°E and 7–35.5°N, in a 580 × 656 box.
const K = 20;
const W = 580;
const H = 656;
const px = (lng) => 20 + (lng - 68) * K;
const py = (lat) => 20 + (35.5 - lat) * K * 1.08;
const PIN_XY = Object.fromEntries(PINS.map(([slug, lat, lng]) => [slug, [px(lng), py(lat)]]));

/** A gentle curve from one stop to the next, bowed to one side like a flight path on a printed map. */
function leg(from, to) {
  const [x1, y1] = PIN_XY[from];
  const [x2, y2] = PIN_XY[to];
  const mx = (x1 + x2) / 2 - (y2 - y1) * 0.18;
  const my = (y1 + y2) / 2 + (x2 - x1) * 0.18;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/** Which stop of the tour is showing. It moves on every few seconds, and stays put for people who ask for less motion. */
function useTour(interval = 4200) {
  const [moves, setMoves] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => {
      if (!document.hidden) setMoves((n) => n + 1);
    }, interval);
    return () => clearInterval(id);
  }, [interval]);
  return moves;
}

/**
 * The left panel: every ANVORA destination as a pin, appearing from the Himalaya down to Kanyakumari so the
 * places themselves draw India. A dotted route then travels the country stop by stop, and a guidebook card
 * shows where it has reached.
 */
function GuideMap({ moves }) {
  const at = (n) => TOUR[((n % TOUR.length) + TOUR.length) % TOUR.length];
  const step = moves % TOUR.length;
  const stop = at(moves);
  // The legs already travelled, newest first; none before the route has moved.
  const trail = [1, 2, 3].filter((k) => moves - k >= 1).map((k) => [at(moves - k - 1).slug, at(moves - k).slug]);
  const [sx, sy] = PIN_XY[stop.slug];
  const current = moves > 0 ? leg(at(moves - 1).slug, stop.slug) : null;

  return (
    <div className="guide-map relative hidden flex-col overflow-hidden border-r border-sand-300 bg-sand-50 lg:flex dark:border-ink-800 dark:bg-ink-950" aria-hidden="true">
      <div className="relative z-10 shrink-0 px-10 pt-8 xl:px-14">
        <p className="small-caps text-sm tracking-[0.25em] text-marigold-700 dark:text-marigold-300">The ANVORA guide · भारत</p>
        <p className="mt-1 font-display text-[clamp(2.2rem,3.6vw,3.2rem)] leading-tight text-ink-900 dark:text-white">
          One country, <span className="accent-italic">{PINS.length} journeys.</span>
        </p>
        <p className="mt-1 text-sm text-ink-600 dark:text-ink-300">Every dot is a place in the guide, from Ladakh down to Kanyakumari.</p>

        {/* The guidebook entry for where the route has reached */}
        <figure key={stop.slug} className="gm-card mt-5 flex max-w-md gap-3 border border-sand-300 bg-[#fffdf8] p-2.5 dark:border-ink-700 dark:bg-ink-900">
          <SmartImage src={stop.image} alt="" className="aspect-square w-20 shrink-0" eager />
          <figcaption className="min-w-0">
            <p className="font-mono text-[10px] tracking-wider text-ink-500 uppercase dark:text-ink-300">Stop {String(step + 1).padStart(2, '0')} of {TOUR.length} · {stop.state}</p>
            <p className="font-display text-xl leading-tight text-ink-900 dark:text-white">{stop.name}</p>
            <p className="truncate text-xs text-ink-600 dark:text-ink-300">{stop.tagline}</p>
            <p className="mt-1 truncate font-mono text-[10px] text-marigold-700 dark:text-marigold-300">Best time: {stop.best}</p>
          </figcaption>
        </figure>
      </div>

      <div className="relative min-h-0 flex-1">
      <svg className="absolute inset-0 size-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
        {/* Graticule, as on a printed map */}
        <g className="gm-grid">
          {[70, 75, 80, 85, 90, 95].map((lng) => (
            <g key={lng}><path d={`M${px(lng)} 4 V${H}`} /><text x={px(lng) + 3} y="14">{lng}°E</text></g>
          ))}
          {[10, 15, 20, 25, 30, 35].map((lat) => (
            <g key={lat}><path d={`M0 ${py(lat)} H${W}`} /><text x="3" y={py(lat) - 4}>{lat}°N</text></g>
          ))}
          <path className="gm-tropic" d={`M0 ${py(23.44)} H${W}`} />
          <text className="gm-tropic-label" x={W - 4} y={py(23.44) + 13} textAnchor="end">Tropic of Cancer</text>
        </g>

        {/* Every destination, appearing north to south */}
        <g>
          {PINS.map(([slug, lat, lng]) => (
            <circle key={slug} cx={px(lng).toFixed(1)} cy={py(lat).toFixed(1)} r="3.2" className="gm-pin" style={{ '--d': `${((37 - lat) * 55).toFixed(0)}ms` }} />
          ))}
        </g>

        {/* The road so far, fading behind */}
        <g className="gm-trail">
          {trail.map(([a, b], k) => <path key={`${a}-${b}`} d={leg(a, b)} style={{ opacity: 0.55 - k * 0.15 }} />)}
        </g>
        {current && (
          <>
            <path key={`leg-${moves}`} d={current} className="gm-leg" pathLength="1" />
            <g key={`trav-${moves}`} className="gm-traveller" style={{ offsetPath: `path('${current}')` }}>
              <circle r="4.5" />
            </g>
          </>
        )}

        {/* Where the route has reached */}
        <g key={`here-${moves}`} transform={`translate(${sx.toFixed(1)} ${sy.toFixed(1)})`} className="gm-here">
          <circle r="16" className="gm-ring" />
          <circle r="16" className="gm-ring gm-ring-late" />
          <circle r="6" className="gm-dot" />
          <text x="13" y="-12" className="gm-label">{stop.name}</text>
        </g>

        {/* Compass */}
        <g transform={`translate(${W - 40} ${H - 40})`} className="gm-compass">
          <path d="M0 -26 L5 0 L0 26 L-5 0 Z" />
          <path d="M-26 0 L0 -5 L26 0 L0 5 Z" opacity="0.5" />
          <text y="-32" textAnchor="middle">N</text>
        </g>
      </svg>
      </div>

    </div>
  );
}

/** On phones the map is hidden, so the current stop of the tour sits above the form instead. */
function StopStrip({ moves }) {
  const stop = TOUR[moves % TOUR.length];
  return (
    <div className="mb-5 lg:hidden" aria-hidden="true">
      <p className="small-caps text-xs tracking-[0.2em] text-marigold-700 dark:text-marigold-300">One country, {PINS.length} journeys</p>
      <figure key={stop.slug} className="gm-card gm-card-flat mt-2 flex items-center gap-3">
        <SmartImage src={stop.image} alt="" className="aspect-square w-14 shrink-0" eager />
        <figcaption className="min-w-0">
          <p className="font-display text-xl leading-tight text-ink-900 dark:text-white">{stop.name} <span className="font-sans text-xs text-ink-500 dark:text-ink-300">{stop.state}</span></p>
          <p className="truncate text-xs text-ink-600 dark:text-ink-300">{stop.tagline}</p>
        </figcaption>
      </figure>
    </div>
  );
}

export default function Login() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPw, setShowPw] = useState(false);
  useDocumentTitle(mode === 'login' ? 'Log in' : 'Create account');
  const moves = useTour();

  const redirectTo = location.state?.from || '/dashboard';
  if (user && !submitting) return <Navigate to={redirectTo} replace />;

  const update = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const switchMode = (m) => {
    setMode(m);
    setErrors({});
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validateAuth(mode, form);
    setErrors(found);
    setServerError('');
    if (Object.keys(found).length) return;
    setSubmitting(true);
    try {
      if (mode === 'login') await login({ email: form.email.trim(), password: form.password });
      else await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err.details) setErrors(err.fieldErrors());
      setServerError(err.message);
      setSubmitting(false);
    }
  };

  const passenger = (mode === 'register' && form.name.trim()) || (form.email.includes('@') ? form.email.split('@')[0] : 'Guest');

  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-[1.1fr_1fr]">
      <GuideMap moves={moves} />

      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md" data-reveal>
        <StopStrip moves={moves} />
        <div className="boarding-pass">
          {/* Ticket header */}
          <div className="flex items-center justify-between bg-ink-900 px-6 py-3 text-sand-50 dark:bg-sand-100 dark:text-ink-950">
            <span className="small-caps text-sm tracking-widest">Boarding pass</span>
            <Plane className="size-5 -rotate-45 text-marigold-400" aria-hidden="true" />
          </div>
          <div className="grid grid-cols-3 gap-2 border-x border-sand-300 bg-[#fffdf8] px-6 pt-5 font-mono text-[11px] text-ink-500 dark:border-ink-700 dark:bg-ink-900">
            <span>PASSENGER<span className="block truncate text-sm text-ink-900 uppercase dark:text-white">{passenger}</span></span>
            <span>FROM<span className="block text-sm text-ink-900 dark:text-white">HOME</span></span>
            <span>TO<span className="block text-sm text-ink-900 dark:text-white">{mode === 'login' ? 'MY TRIPS' : 'NEW ACCOUNT'}</span></span>
          </div>

          <div className="border-x border-sand-300 bg-[#fffdf8] px-6 pt-5 pb-6 dark:border-ink-700 dark:bg-ink-900">
            <h1 className="text-4xl text-ink-900 dark:text-white">{mode === 'login' ? 'Welcome back' : 'Join us'}</h1>
            <p className="mt-1 text-sm text-ink-500 dark:text-ink-300">
              {mode === 'login' ? 'Log in to open your saved trips.' : 'Free. Save plans and open them anywhere.'}
            </p>

            {location.state?.reason && <Alert type="info" className="mt-4">{location.state.reason}</Alert>}

            <div className="mt-5 flex border-b border-sand-300 dark:border-ink-700" role="tablist">
              {['login', 'register'].map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => switchMode(m)}
                  className={`-mb-px border-b-2 px-4 py-2 text-sm transition-colors ${mode === m ? 'border-marigold-500 text-ink-900 dark:text-white' : 'border-transparent text-ink-500 hover:text-ink-900 dark:hover:text-white'}`}
                >
                  {m === 'login' ? 'Log in' : 'Sign up'}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              {mode === 'register' && (
                <Field label="Full name" htmlFor="name" error={errors.name}>
                  <input id="name" className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={(e) => update('name', e.target.value)} autoComplete="name" aria-invalid={Boolean(errors.name)} />
                </Field>
              )}
              <Field label="Email" htmlFor="email" error={errors.email}>
                <input id="email" type="email" className={`input ${errors.email ? 'input-error' : ''}`} value={form.email} onChange={(e) => update('email', e.target.value)} autoComplete="email" aria-invalid={Boolean(errors.email)} />
              </Field>
              <Field label="Password" htmlFor="password" error={errors.password} hint={mode === 'register' ? 'At least 8 characters, with a letter and a number.' : undefined}>
                <div className="relative">
                  <input
                    id="password"
                    type={showPw ? 'text' : 'password'}
                    className={`input pr-11 ${errors.password ? 'input-error' : ''}`}
                    value={form.password}
                    onChange={(e) => update('password', e.target.value)}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    aria-invalid={Boolean(errors.password)}
                  />
                  <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-ink-400 hover:text-ink-700" aria-label={showPw ? 'Hide password' : 'Show password'}>
                    {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </Field>
              {mode === 'register' && (
                <Field label="Confirm password" htmlFor="confirm" error={errors.confirm}>
                  <input id="confirm" type={showPw ? 'text' : 'password'} className={`input ${errors.confirm ? 'input-error' : ''}`} value={form.confirm} onChange={(e) => update('confirm', e.target.value)} autoComplete="new-password" aria-invalid={Boolean(errors.confirm)} />
                </Field>
              )}

              {serverError && <Alert type="error">{serverError}</Alert>}

              <button type="submit" className="btn-primary nudge w-full py-3" disabled={submitting}>
                {submitting ? <Spinner className="size-4" /> : null}
                {mode === 'login' ? 'Board' : 'Create account'} <span className="arrow">→</span>
              </button>
            </form>
          </div>

          {/* Tear-off stub */}
          <div className="ticket-perforation relative h-4 border-x border-sand-300 bg-[#fffdf8] dark:border-ink-700 dark:bg-ink-900" aria-hidden="true" />
          <div className="flex items-center justify-between border-x border-b border-sand-300 bg-[#fffdf8] px-6 py-3 dark:border-ink-700 dark:bg-ink-900" aria-hidden="true">
            <span className="font-mono text-[11px] text-ink-500">SEAT · ANY WINDOW</span>
            <span className="barcode h-8 w-32" />
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}

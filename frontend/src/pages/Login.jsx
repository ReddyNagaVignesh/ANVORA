import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Plane } from 'lucide-react';
import { Field, Alert, Spinner } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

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

// "Welcome" in some of India's languages. The panel cycles through them, one at a time.
const WELCOMES = [
  { text: 'स्वागत है', lang: 'Hindi', code: 'hi' },
  { text: 'స్వాగతం', lang: 'Telugu', code: 'te' },
  { text: 'வணக்கம்', lang: 'Tamil', code: 'ta' },
  { text: 'স্বাগতম', lang: 'Bengali', code: 'bn' },
  { text: 'ಸುಸ್ವಾಗತ', lang: 'Kannada', code: 'kn' },
  { text: 'സ്വാഗതം', lang: 'Malayalam', code: 'ml' },
  { text: 'स्वागत आहे', lang: 'Marathi', code: 'mr' },
  { text: 'સ્વાગત છે', lang: 'Gujarati', code: 'gu' },
  { text: 'ਜੀ ਆਇਆਂ ਨੂੰ', lang: 'Punjabi', code: 'pa' },
  { text: 'ସ୍ୱାଗତ', lang: 'Odia', code: 'or' },
  { text: 'خوش آمدید', lang: 'Urdu', code: 'ur', rtl: true },
  { text: 'Welcome', lang: 'English', code: 'en' },
];

/** Index into WELCOMES that moves on every few seconds, and stays still for people who ask for less motion. */
function useWelcome(interval = 2800) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (reduce?.matches) return undefined;
    const id = setInterval(() => {
      if (!document.hidden) setI((n) => (n + 1) % WELCOMES.length);
    }, interval);
    return () => clearInterval(id);
  }, [interval]);
  return WELCOMES[i];
}

/** A petal shape pointing up from the centre, from radius r1 to r2. */
const petal = (r1, r2, w) => `M0 ${-r1} Q${w} ${-(r1 + r2) / 2} 0 ${-r2} Q${-w} ${-(r1 + r2) / 2} 0 ${-r1}Z`;
const around = (n, offset = 0) => Array.from({ length: n }, (_, k) => offset + (360 / n) * k);

/** A rangoli: rings of petals and dots that bloom in one after another, the outer rings turning slowly in opposite directions. */
function Rangoli({ compact = false }) {
  return (
    <g className="rangoli">
      {!compact && (
        <>
          <g className="rg-ring" style={{ '--i': 5 }}>
            <g className="rg-spin rg-slow-rev">
              {around(36).map((a) => <circle key={a} cx="0" cy="-200" r="2.6" transform={`rotate(${a})`} className="rg-dot" />)}
              <circle r="188" className="rg-line" strokeDasharray="2 7" />
            </g>
          </g>
          <g className="rg-ring" style={{ '--i': 4 }}>
            <g className="rg-spin rg-slow">
              {around(24).map((a) => <path key={a} d={petal(138, 178, 10)} transform={`rotate(${a})`} className="rg-outline" />)}
            </g>
          </g>
          <g className="rg-ring" style={{ '--i': 3 }}>
            <g className="rg-spin rg-mid-rev">
              {around(24, 7.5).map((a) => <circle key={a} cx="0" cy="-128" r="3.4" transform={`rotate(${a})`} className="rg-indigo" />)}
            </g>
          </g>
        </>
      )}
      <g className="rg-ring" style={{ '--i': 2 }}>
        <g className="rg-spin rg-mid">
          {around(16).map((a) => <path key={a} d={petal(76, 118, 15)} transform={`rotate(${a})`} className="rg-peacock" />)}
        </g>
      </g>
      <g className="rg-ring" style={{ '--i': 1 }}>
        <g className="rg-spin rg-fast-rev">
          {around(8, 22.5).map((a) => <path key={a} d={petal(18, 60, 17)} transform={`rotate(${a})`} className="rg-saffron" />)}
          {around(8).map((a) => <path key={a} d={petal(16, 72, 23)} transform={`rotate(${a})`} className="rg-marigold" />)}
        </g>
      </g>
      <g className="rg-ring" style={{ '--i': 0 }}>
        <circle r="17" className="rg-rose" />
        <circle r="7" className="rg-centre" />
      </g>
    </g>
  );
}

/** A palm tree drawn with strokes: a leaning trunk and drooping fronds. */
function Palm({ x, h, lean }) {
  const tx = x + lean;
  const ty = 612 - h;
  return (
    <g className="sil-stroke">
      <path d={`M${x} 612 Q${x + lean * 0.2} ${612 - h * 0.6} ${tx} ${ty}`} strokeWidth="4" />
      {[-36, -26, -14, 12, 24, 34, 2].map((dx, k) => (
        <path key={k} d={`M${tx} ${ty} Q${tx + dx * 0.6} ${ty - 12 + Math.abs(dx) * 0.1} ${tx + dx} ${ty + 6 + Math.abs(dx) * 0.25}`} strokeWidth="3" />
      ))}
    </g>
  );
}

// Clay lamps floating on the water: position, how far they drift and how fast.
const DIYAS = [
  { x: 70, y: 652, dur: 11, delay: 0 },
  { x: 175, y: 670, dur: 14, delay: -5 },
  { x: 300, y: 658, dur: 12, delay: -2 },
  { x: 420, y: 672, dur: 15, delay: -8 },
  { x: 520, y: 650, dur: 10, delay: -3 },
];

// Marigold petals drifting down the panel.
const PETALS = Array.from({ length: 12 }, (_, k) => ({
  left: `${(k * 37 + 5) % 96}%`,
  dur: `${11 + ((k * 7) % 9)}s`,
  delay: `${-((k * 13) % 17)}s`,
  drift: `${((k % 2 ? 1 : -1) * (30 + ((k * 11) % 50)))}px`,
  size: `${9 + ((k * 5) % 7)}px`,
}));

// Snowy peaks along the Himalayan ridge behind the sun.
const PEAKS = [[110, 480], [160, 470], [330, 470], [395, 455], [550, 490]];

/**
 * India at dawn: a rangoli sun rising behind the Himalaya, a skyline of temples, domes, stupas, spires and an arch
 * side by side, lamps floating on the river, and a welcome that changes language every few seconds.
 */
function IndiaPanel({ welcome }) {
  const ref = useRef(null);
  const onMove = (e) => {
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    ref.current.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  const onLeave = () => {
    ref.current.style.setProperty('--mx', '0');
    ref.current.style.setProperty('--my', '0');
  };

  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} className="india relative hidden overflow-hidden border-r border-sand-300 lg:block dark:border-ink-800" aria-hidden="true">
      <svg className="absolute inset-0 size-full" viewBox="0 0 600 700" preserveAspectRatio="xMidYMax slice">
        <defs>
          <radialGradient id="in-sun" cx="50%" cy="50%" r="50%">
            <stop offset="0%" className="in-sun-core" />
            <stop offset="70%" className="in-sun-mid" />
            <stop offset="100%" className="in-sun-edge" />
          </radialGradient>
          <radialGradient id="in-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" className="in-glow-core" />
            <stop offset="100%" className="in-glow-edge" />
          </radialGradient>
          <linearGradient id="in-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" className="in-water-top" />
            <stop offset="100%" className="in-water-bottom" />
          </linearGradient>
          <radialGradient id="in-flame" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffd88a" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#ffb347" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* The sun and its rangoli halo */}
        <g className="layer" style={{ '--depth': 10 }}>
          <circle cx="300" cy="540" r="260" fill="url(#in-glow)" className="in-glow" />
          <circle cx="300" cy="540" r="96" fill="url(#in-sun)" />
          <g transform="translate(300 540)"><Rangoli /></g>
        </g>

        {/* Birds crossing the morning sky */}
        <g className="birds">
          {[[0, 0], [22, 10], [-18, 14]].map(([dx, dy], k) => (
            <path key={k} d={`M${dx} ${dy} q5 -5 9 0 q4 -5 9 0`} className="bird sil-stroke" strokeWidth="1.6" style={{ animationDelay: `${-k * 0.25}s` }} />
          ))}
        </g>

        {/* Himalaya */}
        <g className="layer" style={{ '--depth': 16 }}>
          <path className="in-hill" d="M0 612 L0 540 L40 520 L70 535 L110 480 L135 500 L160 470 L200 515 L240 495 L280 525 L330 470 L360 490 L395 455 L430 500 L470 485 L510 520 L550 490 L600 515 L600 612 Z" />
          {PEAKS.map(([x, y]) => (
            <path key={x} className="in-snow" d={`M${x - 12} ${y + 14} L${x} ${y} L${x + 13} ${y + 15} L${x + 5} ${y + 11} L${x - 2} ${y + 16} L${x - 7} ${y + 11} Z`} />
          ))}
        </g>

        {/* Many faiths and histories on one skyline */}
        <g className="layer" style={{ '--depth': 26 }}>
          <g className="sil">
            {/* Temple with its tower and a small flag */}
            <path d="M100 612 V596 L112 588 L124 596 V612 Z" />
            <path d="M118 612 V586 H126 V578 H134 C136 548 146 520 156 500 L158 492 H162 L164 500 C174 520 184 548 186 578 H194 V586 H202 V612 Z" />
            <ellipse cx="160" cy="490" rx="7" ry="3" />
            <path d="M157 488 Q160 477 163 488 Z" />
            <rect x="159.4" y="462" width="1.2" height="18" />
            <path className="flag" d="M160.6 462 L172 465.5 L160.6 469 Z" />
            {/* Dome with minarets */}
            <path d="M228 612 V600 H342 V612 Z" />
            <path fillRule="evenodd" d="M248 600 V556 H322 V600 Z M276 600 V582 Q285 570 294 582 V600 Z" />
            <path d="M252 556 C252 532 268 521 285 513 C302 521 318 532 318 556 Z" />
            <rect x="284" y="500" width="2" height="14" />
            <path d="M236 600 V530 H242 V600 Z M233 556 H245 V559 H233 Z M234 530 Q239 517 244 530 Z" />
            <path d="M328 600 V530 H334 V600 Z M325 556 H337 V559 H325 Z M326 530 Q331 517 336 530 Z" />
            {/* Stupa */}
            <path d="M360 612 V604 H420 V612 Z" />
            <path d="M364 604 A26 26 0 0 1 416 604 Z" />
            <path d="M384 579 V571 H396 V579 Z M388 571 V552 H392 V571 Z M382 566 H398 V568 H382 Z M384 561 H396 V563 H384 Z M386 556 H394 V558 H386 Z" />
            {/* Steepled hall */}
            <path fillRule="evenodd" d="M436 612 V572 H464 V612 Z M447 600 V590 Q450 584 453 590 V600 Z" />
            <path d="M444 572 V552 H456 V572 Z M442 552 L450 522 L458 552 Z" />
            {/* Memorial arch */}
            <path d="M490 612 V560 H540 V612 H528 V586 Q515 570 502 586 V612 Z" />
            <path d="M486 560 V552 H544 V560 Z M505 552 Q515 540 525 552 Z" />
            <rect x="0" y="608" width="600" height="6" />
          </g>
          <Palm x={30} h={70} lean={10} />
          <Palm x={68} h={54} lean={-8} />
          <Palm x={565} h={64} lean={-10} />
          <Palm x={590} h={48} lean={6} />
        </g>

        {/* The river, with a boat and floating lamps */}
        <g className="layer" style={{ '--depth': 34 }}>
          <rect x="0" y="612" width="600" height="90" fill="url(#in-water)" />
          {[[60, 630, 70], [260, 645, 110], [430, 634, 80], [150, 680, 90], [470, 676, 60]].map(([x, y, w], k) => (
            <path key={k} d={`M${x} ${y} h${w}`} className="shimmer" style={{ animationDelay: `${-k * 1.3}s` }} />
          ))}
          <g transform="translate(0 642)">
            <g className="boat">
              <path className="sil" d="M0 0 Q22 10 46 0 Z" />
              <path className="boat-sail" d="M22 -1 V-26 L36 -3 Z" />
            </g>
          </g>
          {DIYAS.map((d) => (
            <g key={d.x} transform={`translate(${d.x} ${d.y})`}>
              <g className="diya" style={{ animationDuration: `${d.dur}s`, animationDelay: `${d.delay}s` }}>
                <circle cy="-7" r="13" fill="url(#in-flame)" className="diya-glow" />
                <path d="M-9 0 Q0 8 9 0 Q0 2.5 -9 0 Z" className="diya-bowl" />
                <path d="M0 -1.5 Q3 -6 0 -12 Q-3 -6 0 -1.5 Z" className="diya-flame" />
              </g>
            </g>
          ))}
        </g>
      </svg>

      {/* Marigold petals */}
      <div className="petals absolute inset-0 overflow-hidden">
        {PETALS.map((p, k) => (
          <span key={k} className="petal" style={{ left: p.left, width: p.size, height: p.size, '--dur': p.dur, '--delay': p.delay, '--drift': p.drift }} />
        ))}
      </div>

      {/* The welcome */}
      <div className="india-title absolute inset-x-0 top-[8%] px-10 text-center">
        <p className="small-caps text-sm tracking-[0.3em] text-marigold-700 dark:text-marigold-300">भारत · India</p>
        <div className="mt-3 grid h-[clamp(3.6rem,7vw,5.6rem)] place-items-center overflow-hidden">
          <p key={welcome.code} lang={welcome.code} dir={welcome.rtl ? 'rtl' : 'ltr'} className="welcome-word font-display text-[clamp(2.6rem,5.2vw,4.6rem)] leading-tight text-ink-900 dark:text-white">{welcome.text}</p>
        </div>
        <p key={`${welcome.code}-l`} className="welcome-lang font-mono text-[11px] tracking-widest text-ink-500 uppercase dark:text-ink-300">{welcome.lang === 'English' ? 'One welcome, many languages' : `Welcome · ${welcome.lang}`}</p>
        <p className="mt-6 font-display text-2xl text-ink-800 italic dark:text-sand-100" lang="sa">अतिथि देवो भव</p>
        <p className="mt-1 text-sm text-ink-600 dark:text-ink-300">The guest is God. Every traveller is welcome here.</p>
      </div>

      <p className="absolute inset-x-0 bottom-4 text-center font-mono text-[10px] tracking-[0.25em] text-sand-100/80 uppercase">Vasudhaiva Kutumbakam · The world is one family</p>
    </div>
  );
}

/** On phones the big panel is hidden, so a small rangoli and the changing welcome sit above the form instead. */
function IndiaStrip({ welcome }) {
  return (
    <div className="india-strip mb-5 flex items-center gap-4 lg:hidden" aria-hidden="true">
      <svg viewBox="-125 -125 250 250" className="size-16 shrink-0">
        <Rangoli compact />
      </svg>
      <div className="min-w-0">
        <p key={welcome.code} lang={welcome.code} dir={welcome.rtl ? 'rtl' : 'ltr'} className="welcome-word truncate font-display text-3xl text-ink-900 dark:text-white">{welcome.text}</p>
        <p className="text-xs text-ink-500 dark:text-ink-300"><span lang="sa">अतिथि देवो भव</span> · The guest is God</p>
      </div>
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
  const welcome = useWelcome();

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
      <IndiaPanel welcome={welcome} />

      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md" data-reveal>
        <IndiaStrip welcome={welcome} />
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

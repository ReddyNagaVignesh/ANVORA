import { useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Plane } from 'lucide-react';
import SmartImage from '../components/SmartImage.jsx';
import { Field, Alert, Spinner } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { unsplash } from '../config/modules.js';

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

// Postcards on the desk: position, tilt, depth (for mouse parallax) and float timing.
const POSTCARDS = [
  { img: 'photo-1477587458883-47145ed94245', place: 'Jaipur', note: 'Pink walls, blue sky.', pos: 'left-[6%] top-[10%]', rot: -8, depth: 18, dur: 7, delay: 0 },
  { img: 'photo-1506461883276-594a12b11cf3', place: 'Alleppey', note: 'Slept on the water.', pos: 'right-[8%] top-[6%]', rot: 6, depth: 30, dur: 8.5, delay: -2 },
  { img: 'photo-1561359313-0639aad49ca6', place: 'Varanasi', note: 'Lamps at dusk.', pos: 'left-[14%] bottom-[12%]', rot: 5, depth: 24, dur: 9, delay: -4 },
  { img: 'photo-1581793745862-99fde7fa73d2', place: 'Ladakh', note: 'Thin air, big views.', pos: 'right-[12%] bottom-[16%]', rot: -5, depth: 36, dur: 7.8, delay: -1 },
];

/** The animated travel desk on the left: postcards that float, tilt toward the mouse and lift on hover. */
function TravelDesk() {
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
    <div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} className="desk relative hidden overflow-hidden border-r border-sand-300 lg:block dark:border-ink-800" aria-hidden="true">
      {/* Flight path with a looping plane */}
      <svg className="absolute inset-0 size-full" viewBox="0 0 600 700" preserveAspectRatio="none">
        <path id="desk-route" d="M 40 640 C 120 420, 260 560, 300 360 S 480 120, 560 60" fill="none" stroke="var(--color-marigold-500)" strokeWidth="1.5" strokeDasharray="3 9" strokeLinecap="round" opacity="0.6" />
        <g className="desk-plane">
          <path d="M14 0 L-8 -10 L-4 0 L-8 10 Z M-2 0 L-12 -4 L-12 4 Z" fill="var(--color-marigold-600)" />
          <animateMotion dur="14s" repeatCount="indefinite" rotate="auto"><mpath href="#desk-route" /></animateMotion>
        </g>
      </svg>

      <div className="desk-title absolute inset-x-0 top-1/2 -translate-y-1/2 text-center">
        <p className="font-display text-[5.5rem] leading-[0.9] text-ink-900 dark:text-white">Where</p>
        <p className="text-outline font-display text-[5.5rem] leading-[0.9] text-ink-900 italic dark:text-white">to next?</p>
      </div>

      {POSTCARDS.map((c) => (
        <div key={c.place} className={`postcard-parallax absolute ${c.pos}`} style={{ '--depth': c.depth }}>
          <div className="postcard-float" style={{ '--rot': `${c.rot}deg`, animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s` }}>
            <figure className="postcard w-48 bg-[#fffdf8] p-2 pb-3 xl:w-56 dark:bg-ink-100">
              <div className="relative overflow-hidden">
                <SmartImage src={unsplash(c.img, 500)} alt="" className="aspect-[4/3] w-full" eager />
                <span className="stamp absolute top-1.5 right-1.5 border-2 border-dotted border-marigold-600 bg-[#fffdf8] px-1 font-mono text-[9px] text-marigold-700">₹5 · INDIA</span>
              </div>
              <figcaption className="mt-2 flex items-baseline justify-between gap-2 text-ink-900">
                <span className="font-display text-lg italic">{c.place}</span>
                <span className="text-[11px] text-ink-500">{c.note}</span>
              </figcaption>
            </figure>
          </div>
        </div>
      ))}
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
      <TravelDesk />

      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md" data-reveal>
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

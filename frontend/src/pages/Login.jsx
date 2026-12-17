import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Globe, Lock, Mail, User } from 'lucide-react';
import { Alert, Spinner } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import indiaPicture from '../assets/login-india.webp';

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

const NAVY = '#13284f';
const ORANGE = '#f08a24';


/** The ANVORA mark: an "A" with a map pin, a swoosh, a small skyline and a plane on the ring. */
function LogoMark({ className = '' }) {
  return (
    <svg viewBox="0 0 120 120" className={`ml-logo ${className}`} aria-hidden="true">
      <circle cx="60" cy="60" r="50" className="ml-logo-ring" fill="none" stroke={ORANGE} strokeWidth="5" strokeLinecap="round" strokeDasharray="250 64" pathLength="314" transform="rotate(-60 60 60)" />
      <path d="M33 98 L58 24 L64 24 L89 98 L77 98 L61 47 L45 98 Z" fill={NAVY} className="ml-navy" />
      <path d="M61 36 c-6 0 -10 4.5 -10 10 c0 7 10 17 10 17 s10 -10 10 -17 c0 -5.5 -4 -10 -10 -10 z" fill={ORANGE} />
      <circle cx="61" cy="46" r="3.6" fill="#fff" />
      <path d="M14 76 C 40 58, 80 52, 108 44 C 84 58, 48 66, 22 82 Z" fill={NAVY} className="ml-navy" />
      <path d="M18 80 C 44 64, 80 56, 104 47" fill="none" stroke={ORANGE} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M38 98 V92 H42 V88 H44 V92 H47 V86 Q50 80 53 86 V92 H56 V84 L58 80 L60 84 V92 H64 V89 Q67 85 70 89 V92 H74 V87 H76 V92 H82 V98 Z" fill={NAVY} className="ml-navy" opacity="0.85" />
      <g className="ml-logo-plane">
        <path d="M0 0 L14 -4 L18 -12 L21 -12 L19 -3 L26 -5 L28 -9 L30 -9 L29 -3 L30 3 L28 3 L26 -1 L19 1 L21 10 L18 10 L14 2 Z" fill={NAVY} className="ml-navy" transform="translate(86 14) rotate(-28) scale(0.9)" />
      </g>
    </svg>
  );
}

/** The left half: the India travel picture as a rounded card, drifting slowly. */
function Hero() {
  return (
    <section className="relative hidden items-center justify-center px-10 pt-8 pb-24 lg:flex" aria-hidden="true">
      <div className="ml-photo-img relative aspect-[556/662] h-[min(860px,calc(100vh-11rem))] max-w-full overflow-hidden rounded-[32px] shadow-[0_30px_60px_-25px_rgba(19,40,79,0.55)]">
        <img src={indiaPicture} alt="" className="ml-photo-zoom size-full object-cover" />
      </div>
    </section>
  );
}

/** A pill-shaped input with an icon on the left, a hidden label for screen readers and an error line below. */
function IconField({ id, label, icon: Icon, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="sr-only">{label}</label>
      <div className={`relative flex items-center rounded-2xl border bg-white transition-colors focus-within:border-[#f08a24] focus-within:ring-2 focus-within:ring-[#f08a24]/25 dark:bg-ink-950 ${error ? 'border-red-500' : 'border-slate-200 dark:border-ink-700'}`}>
        <Icon className="pointer-events-none absolute left-4 size-5 text-[#13284f] dark:text-sand-100" aria-hidden="true" />
        {children}
      </div>
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 pl-2 text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}

const inputClass = 'w-full rounded-2xl bg-transparent py-3.5 pr-4 pl-12 text-[15px] text-[#13284f] placeholder:text-slate-400 focus:outline-none dark:text-white';
const socialClass = 'flex cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-sm text-[#13284f] opacity-75 dark:border-ink-700 dark:bg-ink-800 dark:text-sand-100';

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

  const isLogin = mode === 'login';

  return (
    <div className="ml-page relative grid min-h-[calc(100vh-4rem)] overflow-hidden lg:grid-cols-[1.12fr_1fr]">
      <Hero />

      <div className="ml-right relative flex items-center justify-center px-4 pt-6 pb-24 sm:px-8 lg:pt-10 lg:pb-28">
        <div className="relative z-10 w-full max-w-md">
          {/* Phones: a short banner in place of the big picture */}
          <div className="ml-in relative mb-4 h-44 overflow-hidden rounded-[24px] shadow-md lg:hidden" style={{ '--d': 0 }} aria-hidden="true">
            <img src={indiaPicture} alt="" className="size-full object-cover object-[50%_42%]" />
          </div>

          <div className="ml-card relative overflow-hidden rounded-[28px] border border-white/80 bg-white/95 px-6 pt-5 pb-10 shadow-[0_30px_60px_-25px_rgba(19,40,79,0.45)] backdrop-blur sm:px-9 dark:border-ink-700 dark:bg-ink-900/95">
            <div className="ml-card-corner" aria-hidden="true" />
            <div className="relative flex justify-end">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#13284f] shadow-sm dark:border-ink-700 dark:bg-ink-800 dark:text-sand-100" title="The site is in English">
                <Globe className="size-4" aria-hidden="true" /> English
              </span>
            </div>

            <div className="relative text-center">
              <LogoMark className="mx-auto -mt-3 hidden size-24 sm:block" />
              <h1 className="ml-up mt-1 text-[2rem] font-bold text-[#13284f] dark:text-white" style={{ '--d': 1 }}>{isLogin ? 'Welcome Back!' : 'Create Your Account'}</h1>
              <p className="ml-up mt-1 text-[15px] text-[#13284f]/80 dark:text-ink-300" style={{ '--d': 2 }}>{isLogin ? 'Login to continue your journey' : 'Free. Save your trips and open them anywhere'}</p>
              <span className="ml-underline mx-auto mt-2 block h-[3px] w-28 rounded-full bg-gradient-to-r from-[#f08a24] to-[#f6b35c]" aria-hidden="true" />
            </div>

            {location.state?.reason && <Alert type="info" className="mt-5">{location.state.reason}</Alert>}

            <form onSubmit={handleSubmit} noValidate className="relative mt-6 space-y-4">
              {!isLogin && (
                <div className="ml-up" style={{ '--d': 3 }}>
                  <IconField id="name" label="Full name" icon={User} error={errors.name}>
                    <input id="name" className={inputClass} placeholder="Full name" value={form.name} onChange={(e) => update('name', e.target.value)} autoComplete="name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'name-error' : undefined} />
                  </IconField>
                </div>
              )}
              <div className="ml-up" style={{ '--d': 3 }}>
                <IconField id="email" label="Email address" icon={Mail} error={errors.email}>
                  <input id="email" type="email" className={inputClass} placeholder="Email address" value={form.email} onChange={(e) => update('email', e.target.value)} autoComplete="email" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} />
                </IconField>
              </div>
              <div className="ml-up" style={{ '--d': 4 }}>
                <IconField id="password" label="Password" icon={Lock} error={errors.password}>
                  <input
                    id="password"
                    type={showPw ? 'text' : 'password'}
                    className={`${inputClass} pr-12`}
                    placeholder="Password"
                    value={form.password}
                    onChange={(e) => update('password', e.target.value)}
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'password-error' : undefined}
                  />
                  <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-slate-500 hover:text-[#13284f] dark:hover:text-white" aria-label={showPw ? 'Hide password' : 'Show password'}>
                    {showPw ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                  </button>
                </IconField>
                {!isLogin && !errors.password && <p className="mt-1.5 pl-2 text-xs text-slate-500 dark:text-ink-300">At least 8 characters, with a letter and a number.</p>}
              </div>
              {!isLogin && (
                <div className="ml-up" style={{ '--d': 5 }}>
                  <IconField id="confirm" label="Confirm password" icon={Lock} error={errors.confirm}>
                    <input id="confirm" type={showPw ? 'text' : 'password'} className={inputClass} placeholder="Confirm password" value={form.confirm} onChange={(e) => update('confirm', e.target.value)} autoComplete="new-password" aria-invalid={Boolean(errors.confirm)} aria-describedby={errors.confirm ? 'confirm-error' : undefined} />
                  </IconField>
                </div>
              )}

              {isLogin && (
                <div className="ml-up flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-[#13284f] dark:text-sand-100" style={{ '--d': 5 }}>
                  <span className="inline-flex items-center gap-2"><CheckCircle2 className="size-4 text-[#f08a24]" aria-hidden="true" /> You stay signed in on this device</span>
                  <Link to="/contact" className="font-medium whitespace-nowrap hover:text-[#f08a24]">Forgot Password?</Link>
                </div>
              )}

              {serverError && <Alert type="error">{serverError}</Alert>}

              <div className="ml-up" style={{ '--d': 6 }}>
                <button type="submit" className="ml-login-btn flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-lg font-semibold text-white disabled:opacity-70" disabled={submitting}>
                  {submitting ? <Spinner className="size-5" /> : null}
                  {isLogin ? 'Login' : 'Create account'} <span className="ml-arrow" aria-hidden="true">→</span>
                </button>
              </div>
            </form>

            <div className="ml-up relative mt-5" style={{ '--d': 7 }}>
              <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-ink-300">
                <span className="h-px flex-1 bg-slate-200 dark:bg-ink-700" /> or <span className="h-px flex-1 bg-slate-200 dark:bg-ink-700" />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button type="button" disabled className={socialClass} title="Coming soon">
                  <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8z" /><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24z" /><path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.9z" /><path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" /></svg>
                  Google
                </button>
                <button type="button" disabled className={socialClass} title="Coming soon">
                  <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true"><path fill="#F25022" d="M1 1h10v10H1z" /><path fill="#7FBA00" d="M13 1h10v10H13z" /><path fill="#00A4EF" d="M1 13h10v10H1z" /><path fill="#FFB900" d="M13 13h10v10H13z" /></svg>
                  Microsoft
                </button>
              </div>
              <p className="mt-2 text-center text-xs text-slate-500 dark:text-ink-300">Google and Microsoft sign-in are coming soon.</p>
              <p className="mt-5 text-center text-[15px] text-[#13284f] dark:text-sand-100">
                {isLogin ? 'Don’t have an account?' : 'Already have an account?'}{' '}
                <button type="button" onClick={() => switchMode(isLogin ? 'register' : 'login')} className="font-semibold text-[#f08a24] hover:underline">
                  {isLogin ? 'Sign Up' : 'Login'}
                </button>
              </p>
            </div>

            {/* Faint temple skyline along the foot of the card */}
            <svg viewBox="0 0 400 60" className="pointer-events-none absolute inset-x-0 bottom-0 h-12 w-full opacity-[0.09] dark:opacity-20" preserveAspectRatio="none" aria-hidden="true">
              <path fill="#13284f" d="M0 60 V48 H20 V40 H26 V48 H40 V30 L46 18 L52 30 V48 H70 V42 Q80 30 90 42 V48 H110 V36 H116 V26 H122 V36 H128 V48 H150 V20 L156 8 L162 20 V48 H180 V40 Q195 24 210 40 V48 H230 V34 H236 V48 H250 V28 L256 14 L262 28 V48 H285 V38 Q298 28 311 38 V48 H330 V24 H334 V16 H338 V24 H342 V48 H360 V40 H372 V48 H400 V60 Z" />
            </svg>
          </div>
        </div>
      </div>

      {/* Navy wave with an orange edge across the foot of the page, and a compass */}
      <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full sm:h-24" aria-hidden="true">
        <path d="M0 70 C 300 120, 640 40, 980 70 S 1360 40, 1440 20 V120 H0 Z" fill={ORANGE} />
        <path d="M0 84 C 300 130, 640 54, 980 84 S 1360 56, 1440 36 V120 H0 Z" fill={NAVY} />
      </svg>
      <svg viewBox="-30 -30 60 60" className="ml-compass pointer-events-none absolute right-6 bottom-3 hidden size-16 sm:block" aria-hidden="true">
        <circle r="22" fill="none" stroke="#9fb3d4" strokeWidth="1.5" />
        <path d="M0 -28 L5 0 L0 28 L-5 0 Z M-28 0 L0 -5 L28 0 L0 5 Z" fill="#9fb3d4" />
      </svg>
    </div>
  );
}

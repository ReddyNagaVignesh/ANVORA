import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { Alert, Spinner } from '../components/ui.jsx';
import { appleSignIn, googleAccessToken, loadApple, loadGoogle } from '../services/socialSignIn.js';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import indiaPicture from '../assets/login-india.webp';
import logoPicture from '../assets/login-logo.webp';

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


/** Birds that cross the sky in the picture, flapping as they go. */
function Birds() {
  return (
    <svg className="lx-birds pointer-events-none absolute top-[14%] left-0 h-[14%] w-full" viewBox="0 0 400 60" preserveAspectRatio="xMinYMid meet" aria-hidden="true">
      {[[0, 20, 1], [26, 8, 0.8], [48, 30, 0.7]].map(([x, y, s], k) => (
        <g key={k} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M0 0 q7 -7 13 0 q6 -7 13 0" className="lx-bird" style={{ animationDelay: `${-k * 0.25}s` }} />
        </g>
      ))}
    </svg>
  );
}

/** The left side: the India picture, with a glowing sun, shimmering water, birds and a light sweep over the icons. */
function Picture() {
  return (
    <div className="lx-picture relative hidden aspect-[856/980] overflow-hidden lg:block" aria-hidden="true">
      <div className="lx-zoom absolute inset-0">
        <img src={indiaPicture} alt="" className="size-full object-cover" />
        <span className="lx-sun absolute top-[43%] left-[38%] size-[18%] -translate-1/2 rounded-full" />
        <span className="lx-shimmer absolute top-[63%] left-[4%] h-[1.2%] w-[24%] rounded-full" />
        <span className="lx-shimmer absolute top-[67%] left-[30%] h-[1%] w-[20%] rounded-full" style={{ animationDelay: '-2.2s' }} />
        <span className="lx-shimmer absolute top-[71%] left-[10%] h-[1%] w-[22%] rounded-full" style={{ animationDelay: '-4s' }} />
        <Birds />
        <span className="lx-sweep absolute inset-x-0 top-[80%] bottom-0" />
      </div>
      {/* Curved orange edge where the picture meets the form */}
      <svg className="absolute inset-y-0 -right-px h-full w-[calc(16%+2px)]" viewBox="0 0 140 980" preserveAspectRatio="none">
        <defs>
          <linearGradient id="lx-edge" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffc86b" />
            <stop offset="0.6" stopColor="#f7941d" />
            <stop offset="1" stopColor="#f26a0a" />
          </linearGradient>
        </defs>
        <path d="M140 0 C 118 160, 112 300, 116 430 C 120 560, 92 700, 98 820 C 102 900, 124 950, 140 980 Z" className="lx-edge-fill" />
        <path d="M140 0 C 118 160, 112 300, 116 430 C 120 560, 92 700, 98 820 C 102 900, 124 950, 140 980" fill="none" stroke="url(#lx-edge)" strokeWidth="10" />
      </svg>
    </div>
  );
}

/** A labelled field with an icon inside a soft grey box, and an error line below. */
function Field({ id, label, icon: Icon, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-semibold text-[#13284f] dark:text-white">{label}</label>
      <div className={`relative flex items-center rounded-xl border bg-slate-50 transition-colors focus-within:border-[#f7941d] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#f7941d]/25 dark:bg-ink-950 dark:focus-within:bg-ink-950 ${error ? 'border-red-500' : 'border-slate-200 dark:border-ink-700'}`}>
        <Icon className="pointer-events-none absolute left-4 size-5 text-slate-600 dark:text-ink-300" aria-hidden="true" />
        {children}
      </div>
      {error ? <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{error}</p> : hint}
    </div>
  );
}

const inputClass = 'w-full rounded-xl bg-transparent py-3.5 pr-4 pl-12 text-[15px] text-[#13284f] placeholder:text-slate-400 focus:outline-none dark:text-white';
const socialClass =
  'flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white py-3 text-sm font-medium text-[#13284f] transition enabled:hover:-translate-y-0.5 enabled:hover:border-slate-300 enabled:hover:shadow-md disabled:cursor-not-allowed disabled:opacity-75 dark:border-ink-700 dark:bg-ink-800 dark:text-sand-100';

export default function Login() {
  const { user, login, register, loginWithGoogle, loginWithApple } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [providers, setProviders] = useState({ google: null, apple: null });
  const [ready, setReady] = useState({ google: false, apple: false });
  const [socialBusy, setSocialBusy] = useState('');

  useEffect(() => {
    let live = true;
    api.auth
      .providers()
      .then((p) => {
        if (!live) return;
        setProviders({ google: p.google || null, apple: p.apple || null });
        if (p.google) loadGoogle().then(() => live && setReady((r) => ({ ...r, google: true }))).catch(() => {});
        if (p.apple) loadApple().then(() => live && setReady((r) => ({ ...r, apple: true }))).catch(() => {});
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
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

  const socialSignIn = async (which) => {
    setServerError('');
    setSocialBusy(which);
    setSubmitting(true);
    try {
      if (which === 'google') await loginWithGoogle(await googleAccessToken(providers.google.clientId));
      else await loginWithApple(await appleSignIn(providers.apple));
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (!/cancelled/i.test(err.message)) setServerError(err.message);
      setSocialBusy('');
      setSubmitting(false);
    }
  };

  const isLogin = mode === 'login';
  const offline = ['google', 'apple'].filter((k) => !providers[k]).map((k) => (k === 'google' ? 'Google' : 'Apple'));

  return (
    <div className="lx-page relative isolate flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden px-4 py-10 sm:px-6 sm:py-6 lg:py-8">
      {/* Phones only: the full picture fills the screen behind the card */}
      <div className="lx-phone-bg absolute inset-0 -z-10 sm:hidden" aria-hidden="true">
        <img src={indiaPicture} alt="" className="lx-zoom absolute inset-x-0 top-[-90%] h-[258%] w-full object-cover object-top" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/5 via-black/20 to-black/45" />
      </div>
      <div className="lx-frame relative grid w-full max-w-[1280px] overflow-hidden rounded-[32px] bg-white max-sm:bg-white/80 max-sm:shadow-2xl max-sm:ring-white/40 max-sm:backdrop-blur-sm dark:max-sm:bg-ink-900/70 shadow-[0_40px_80px_-40px_rgba(19,40,79,0.55)] ring-1 ring-black/5 lg:w-auto lg:grid-cols-[auto_minmax(440px,560px)] dark:bg-ink-900 dark:ring-white/10">
        <Picture />

        {/* Tablets: the picture as a banner above the form */}
        <div className="relative hidden h-60 overflow-hidden sm:block lg:hidden" aria-hidden="true">
          <img src={indiaPicture} alt="" className="lx-zoom size-full object-cover object-[50%_60%]" />
        </div>

        <div className="lx-form relative flex flex-col overflow-y-auto px-6 py-7 sm:px-12 lg:px-12 lg:py-6">
          <div className="my-auto">
          <div className="text-center">
            <img src={logoPicture} alt="ANVORA" width="200" height="172" className="lx-logo lx-up mx-auto h-auto w-28 sm:w-32 " style={{ '--d': 0 }} />
            <h1 className="lx-up mt-2 text-[2rem] leading-tight font-bold text-[#13284f] sm:text-[2.3rem] dark:text-white" style={{ '--d': 1 }}>{isLogin ? 'Welcome Back!' : 'Create Your Account'}</h1>
            <p className="lx-up mt-1 text-[15px] text-slate-600 dark:text-ink-300" style={{ '--d': 2 }}>{isLogin ? 'Login to continue your journey across India' : 'Free. Save your trips and open them anywhere'}</p>
          </div>

          {location.state?.reason && <Alert type="info" className="mt-5">{location.state.reason}</Alert>}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {!isLogin && (
              <div className="lx-up" style={{ '--d': 3 }}>
                <Field id="name" label="Full name" icon={User} error={errors.name}>
                  <input id="name" className={inputClass} placeholder="Enter your name" value={form.name} onChange={(e) => update('name', e.target.value)} autoComplete="name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'name-error' : undefined} />
                </Field>
              </div>
            )}
            <div className="lx-up" style={{ '--d': 3 }}>
              <Field id="email" label="Email" icon={Mail} error={errors.email}>
                <input id="email" type="email" className={inputClass} placeholder="Enter your email" value={form.email} onChange={(e) => update('email', e.target.value)} autoComplete="email" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} />
              </Field>
            </div>
            <div className="lx-up" style={{ '--d': 4 }}>
              <Field
                id="password"
                label="Password"
                icon={Lock}
                error={errors.password}
                hint={!isLogin && <p className="mt-1.5 text-xs text-slate-500 dark:text-ink-300">At least 8 characters, with a letter and a number.</p>}
              >
                <input
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  className={`${inputClass} pr-12`}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                />
                <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-slate-600 hover:text-[#13284f] dark:text-ink-300 dark:hover:text-white" aria-label={showPw ? 'Hide password' : 'Show password'}>
                  {showPw ? <Eye className="size-5" /> : <EyeOff className="size-5" />}
                </button>
              </Field>
            </div>
            {!isLogin && (
              <div className="lx-up" style={{ '--d': 5 }}>
                <Field id="confirm" label="Confirm password" icon={Lock} error={errors.confirm}>
                  <input id="confirm" type={showPw ? 'text' : 'password'} className={inputClass} placeholder="Enter your password again" value={form.confirm} onChange={(e) => update('confirm', e.target.value)} autoComplete="new-password" aria-invalid={Boolean(errors.confirm)} aria-describedby={errors.confirm ? 'confirm-error' : undefined} />
                </Field>
              </div>
            )}

            {isLogin && (
              <div className="lx-up -mt-1 text-right" style={{ '--d': 5 }}>
                <Link to="/contact" className="text-[15px] font-medium text-[#f26a0a] hover:underline">Forgot Password?</Link>
              </div>
            )}

            {serverError && <Alert type="error">{serverError}</Alert>}

            <div className="lx-up" style={{ '--d': 6 }}>
              <button type="submit" className="lx-btn flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-xl font-semibold text-white disabled:opacity-70" disabled={submitting}>
                {submitting ? <Spinner className="size-5" /> : null}
                {isLogin ? 'Login' : 'Create account'}
              </button>
            </div>
          </form>

          <div className="lx-up mt-5" style={{ '--d': 7 }}>
            <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-ink-300">
              <span className="h-px flex-1 bg-slate-200 dark:bg-ink-700" /> or <span className="h-px flex-1 bg-slate-200 dark:bg-ink-700" />
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button type="button" disabled={!providers.google || !ready.google || submitting} onClick={() => socialSignIn('google')} className={socialClass} title={providers.google ? undefined : 'Coming soon'}>
                {socialBusy === 'google' ? <Spinner className="size-5" /> : <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8z" /><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24z" /><path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.9z" /><path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" /></svg>}
                Continue with Google
              </button>
              <button type="button" disabled={!providers.apple || !ready.apple || submitting} onClick={() => socialSignIn('apple')} className={socialClass} title={providers.apple ? undefined : 'Coming soon'}>
                {socialBusy === 'apple' ? <Spinner className="size-5" /> : <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true"><path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.8-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.4-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.1zM13.9 4.9c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.1.1 2.3-.6 3-1.5z" /></svg>}
                Continue with Apple
              </button>
            </div>
            <p className="mt-2 text-center text-xs text-slate-500 dark:text-ink-300">
              {offline.length > 0 && <>{offline.join(' and ')} sign-in {offline.length > 1 ? 'are' : 'is'} coming soon. · </>}
              <Link to="/privacy" className="hover:underline">Privacy policy</Link>
            </p>
            <p className="mt-5 text-center text-[16px] text-[#13284f] dark:text-sand-100">
              {isLogin ? 'Don’t have an account?' : 'Already have an account?'}{' '}
              <button type="button" onClick={() => switchMode(isLogin ? 'register' : 'login')} className="font-semibold text-[#f26a0a] hover:underline">
                {isLogin ? 'Sign Up' : 'Login'}
              </button>
            </p>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}

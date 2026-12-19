import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Pencil, ChevronRight, ChevronLeft, Map as MapIcon, Bell, BellOff, BellRing, Languages, LifeBuoy, KeyRound, Moon, LogOut, Trash2, Lock, Check, ShieldCheck, Smartphone, Eye, EyeOff,
} from 'lucide-react';
import { Alert, Field, Spinner } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { api, tokenStore } from '../services/api.js';
import { INTERESTS } from '../config/modules.js';
import { Avatar, STYLES, fmt } from './DashboardOverview.jsx';
import { REMINDERS, askPermission, getPrefs, notificationState, sendTest, setPrefs } from '../services/notifications.js';

/**
 * "My profile": a menu screen (photo, name, email, a list of rows, log out) and an edit screen
 * (photo, name, surname, email, town, phone, travel style, interests, save).
 */
export default function ProfilePanel({ view, onEdit, onNotifications, onPassword, onBack, onTab, onSignOut, tripCount }) {
  return (
    <div className="mx-auto max-w-xl">
      {view === 'edit' ? (
        <EditProfile onBack={onBack} />
      ) : view === 'notifications' ? (
        <Notifications onBack={onBack} />
      ) : view === 'password' ? (
        <ChangePassword onBack={onBack} />
      ) : (
        <ProfileMenu onEdit={onEdit} onNotifications={onNotifications} onPassword={onPassword} onTab={onTab} onSignOut={onSignOut} tripCount={tripCount} />
      )}
    </div>
  );
}

function ProfileMenu({ onEdit, onNotifications, onPassword, onTab, onSignOut, tripCount }) {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  const notifyOn = notificationState() === 'granted' && getPrefs().tripReminders;

  return (
    <section aria-labelledby="my-profile-heading">
      <h2 id="my-profile-heading" className="text-center font-display text-2xl text-ink-900 dark:text-white">My profile</h2>

      <div className="mt-6 flex items-center gap-4">
        <Avatar user={user} size="size-16 text-2xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-xl text-ink-900 dark:text-white">{user.name}</p>
          <p className="truncate text-sm text-ink-500 dark:text-ink-300">{user.email}</p>
        </div>
        <button type="button" onClick={onEdit} className="grid size-10 place-items-center rounded-full text-ink-600 transition hover:bg-sand-100 dark:text-ink-200 dark:hover:bg-ink-800" aria-label="Edit profile">
          <Pencil className="size-5" />
        </button>
      </div>

      <ul className="mt-6 space-y-2">
        <MenuRow icon={MapIcon} label="My trips" detail={String(tripCount)} onClick={() => onTab('all')} />
        <MenuRow icon={Bell} label="Notifications" detail={notifyOn ? 'On' : 'Off'} onClick={onNotifications} />
        <MenuRow icon={Languages} label="Language" detail="Language assistant" to="/phrases" />
        <MenuRow icon={LifeBuoy} label="Help center" to="/contact" />
        <MenuRow icon={KeyRound} label="Change password" detail={user.hasPassword === false ? 'Google sign-in' : undefined} onClick={onPassword} />
        <li>
          <div className="flex items-center gap-3 rounded-xl bg-sand-100 px-4 py-3 dark:bg-ink-800">
            <Moon className="size-5 text-marigold-600 dark:text-marigold-300" aria-hidden="true" />
            <span id="dark-theme-label" className="flex-1 text-sm font-medium text-ink-800 dark:text-ink-100">Dark theme</span>
            <button
              type="button"
              role="switch"
              aria-checked={dark}
              aria-labelledby="dark-theme-label"
              onClick={toggle}
              className={`relative h-6 w-11 rounded-full transition ${dark ? 'bg-lagoon-500' : 'bg-sand-300 dark:bg-ink-600'}`}
            >
              <span className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform ${dark ? 'translate-x-5' : ''}`} />
            </button>
          </div>
        </li>
      </ul>

      <p className="mt-6 text-center text-xs text-ink-400">
        Only you can see your profile and saved trips. <Link to="/privacy" className="underline">Privacy policy</Link>
      </p>

      <div className="mt-6 flex justify-center">
        <button type="button" onClick={onSignOut} className="btn-ghost text-marigold-600 dark:text-marigold-300">
          <LogOut className="size-4" /> Log out
        </button>
      </div>
    </section>
  );
}

function MenuRow({ icon: Icon, label, detail, to, onClick, soon }) {
  const inner = (
    <>
      <Icon className="size-5 text-marigold-600 dark:text-marigold-300" aria-hidden="true" />
      <span className="flex-1 text-sm font-medium text-ink-800 dark:text-ink-100">{label}</span>
      {soon ? (
        <span className="rounded-full border border-sand-300 px-2 py-0.5 text-[11px] text-ink-500 dark:border-ink-600 dark:text-ink-400">Coming soon</span>
      ) : (
        <>
          {detail && <span className="text-xs text-ink-400">{detail}</span>}
          <ChevronRight className="size-4 text-ink-400" aria-hidden="true" />
        </>
      )}
    </>
  );
  const cls = 'flex w-full items-center gap-3 rounded-xl bg-sand-100 px-4 py-3 text-left transition dark:bg-ink-800';
  return (
    <li>
      {soon ? (
        <div className={`${cls} opacity-70`} aria-disabled="true">{inner}</div>
      ) : to ? (
        <Link to={to} className={`${cls} hover:bg-sand-200 dark:hover:bg-ink-700`}>{inner}</Link>
      ) : (
        <button type="button" onClick={onClick} className={`${cls} hover:bg-sand-200 dark:hover:bg-ink-700`}>{inner}</button>
      )}
    </li>
  );
}

// The account keeps one name; the form shows it as name and surname (first word, then the rest).
const fromUser = (u) => {
  const [first = '', ...rest] = (u.name || '').trim().split(/\s+/);
  return {
    firstName: first,
    surname: rest.join(' '),
    homeCity: u.homeCity || '',
    phone: u.phone || '',
    travelStyle: u.preferences?.travelStyle || 'standard',
    interests: u.preferences?.interests || [],
  };
};

const PHONE_RE = /^\+?[0-9][0-9 ()-]{5,18}[0-9]$/;

function EditProfile({ onBack }) {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(() => fromUser(user));
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setStatus(null);
  };
  const toggleInterest = (v) =>
    set('interests', form.interests.includes(v) ? form.interests.filter((x) => x !== v) : [...form.interests, v]);

  const fullName = `${form.firstName.trim()} ${form.surname.trim()}`.trim();
  const nameError = fullName.length < 2 ? 'Name must be 2–60 characters.' : fullName.length > 60 ? 'Name and surname together must be 60 characters or fewer.' : '';
  const phoneError = form.phone.trim() && !PHONE_RE.test(form.phone.trim()) ? 'Use digits, with + and spaces if you like, e.g. +91 98765 43210.' : '';
  const original = fromUser(user);
  const changed = JSON.stringify(form) !== JSON.stringify(original);

  const save = async (e) => {
    e.preventDefault();
    if (nameError || phoneError || !changed) return;
    setSaving(true);
    try {
      const d = await api.auth.update({
        name: fullName,
        homeCity: form.homeCity.trim(),
        phone: form.phone.trim(),
        preferences: { travelStyle: form.travelStyle, interests: form.interests },
      });
      setUser(d.user);
      setForm(fromUser(d.user));
      setStatus({ type: 'success', text: 'Your profile is saved.' });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate aria-labelledby="edit-profile-heading">
      <div className="relative flex items-center justify-center">
        <button type="button" onClick={onBack} className="absolute left-0 grid size-10 place-items-center rounded-full text-ink-600 transition hover:bg-sand-100 dark:text-ink-200 dark:hover:bg-ink-800" aria-label="Back to my profile">
          <ChevronLeft className="size-5" />
        </button>
        <h2 id="edit-profile-heading" className="font-display text-2xl text-ink-900 dark:text-white">Edit profile</h2>
      </div>

      <div className="mt-6 flex flex-col items-center">
        <Avatar user={user} size="size-20 text-3xl" />
        {!user.avatar && <p className="mt-2 text-xs text-ink-400">Your initials show here. Sign in with Google to use your Google photo.</p>}
      </div>

      <div className="mt-6 space-y-4">
        <Field label="Your name" htmlFor="profile-first" error={nameError}>
          <input id="profile-first" className={`input ${nameError ? 'input-error' : ''}`} value={form.firstName} maxLength={60} autoComplete="given-name" onChange={(e) => set('firstName', e.target.value)} aria-invalid={Boolean(nameError)} />
        </Field>
        <Field label="Surname" htmlFor="profile-surname">
          <input id="profile-surname" className="input" value={form.surname} maxLength={59} autoComplete="family-name" onChange={(e) => set('surname', e.target.value)} />
        </Field>
        <Field label="Email" htmlFor="profile-email" hint="Your sign-in email can't be changed here.">
          <div className="relative">
            <input id="profile-email" className="input pr-9 opacity-75" value={user.email} readOnly />
            <Lock className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
          </div>
        </Field>
        <Field label="Town" htmlFor="profile-city" hint="Where your trips usually start.">
          <input id="profile-city" className="input" value={form.homeCity} maxLength={60} placeholder="e.g. Guntur" autoComplete="address-level2" onChange={(e) => set('homeCity', e.target.value)} />
        </Field>
        <Field label="Phone number" htmlFor="profile-phone" error={phoneError} hint={phoneError ? undefined : 'Optional. Only you can see it.'}>
          <input id="profile-phone" type="tel" inputMode="tel" className={`input ${phoneError ? 'input-error' : ''}`} value={form.phone} maxLength={20} placeholder="+91 98765 43210" autoComplete="tel" onChange={(e) => set('phone', e.target.value)} aria-invalid={Boolean(phoneError)} />
        </Field>

        <Field label="Travel style" htmlFor="profile-style">
          <div id="profile-style" role="radiogroup" aria-label="Travel style" className="grid grid-cols-3 gap-1 rounded-xl bg-sand-100 p-1 dark:bg-ink-800">
            {STYLES.map((s) => (
              <button
                key={s.value}
                type="button"
                role="radio"
                aria-checked={form.travelStyle === s.value}
                onClick={() => set('travelStyle', s.value)}
                className={`rounded-lg py-2 text-xs font-semibold transition ${form.travelStyle === s.value ? 'bg-white text-lagoon-800 shadow-soft dark:bg-ink-700 dark:text-white' : 'text-ink-500 hover:text-ink-800 dark:text-ink-300'}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-ink-400">{STYLES.find((s) => s.value === form.travelStyle)?.hint}</p>
        </Field>

        <fieldset>
          <legend className="label">Interests</legend>
          <div className="flex flex-wrap gap-2">
            {INTERESTS.map((i) => {
              const on = form.interests.includes(i.value);
              return (
                <button key={i.value} type="button" aria-pressed={on} onClick={() => toggleInterest(i.value)} className={`chip ${on ? 'chip-active' : ''}`}>
                  {on && <Check className="size-3.5" aria-hidden="true" />}
                  {i.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      {status && <Alert type={status.type} className="mt-6">{status.text}</Alert>}

      <div className="mt-8 flex flex-col items-center gap-3 border-t border-sand-300 pt-6 dark:border-ink-700">
        {user.createdAt && (
          <p className="flex items-center gap-1.5 text-xs text-ink-400">
            <ShieldCheck className="size-3.5" aria-hidden="true" /> Member since {fmt(user.createdAt)}
          </p>
        )}
        <Link to="/contact" className="inline-flex items-center gap-1.5 text-sm text-red-600 hover:underline dark:text-red-400">
          <Trash2 className="size-4" aria-hidden="true" /> Delete account
        </Link>
        <p className="text-center text-xs text-ink-400">Send us a message from the Contact page and we'll delete your account and trips.</p>
      </div>

      <div className="mt-6 flex flex-col gap-2">
        <button type="submit" className="btn-primary w-full justify-center py-3 text-base" disabled={saving || !changed || Boolean(nameError) || Boolean(phoneError)}>
          {saving ? <Spinner className="size-4" /> : null} Save
        </button>
        {changed && (
          <button type="button" className="btn-ghost justify-center" onClick={() => { setForm(original); setStatus(null); }}>
            Undo changes
          </button>
        )}
      </div>
    </form>
  );
}

function Switch({ checked, onChange, labelledBy, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-40 ${checked ? 'bg-lagoon-500' : 'bg-sand-300 dark:bg-ink-600'}`}
    >
      <span className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
    </button>
  );
}

const STATE_TEXT = {
  granted: ['Notifications are allowed', 'This browser lets ANVORA show you notifications.'],
  default: ['Notifications are off', 'Turn them on and your browser will ask whether ANVORA may show notifications.'],
  denied: ['Notifications are blocked', 'This browser is set to block notifications from ANVORA.'],
  'ios-home-screen': ['Add ANVORA to your Home Screen first', 'On iPhone and iPad, Apple only allows notifications from sites added to the Home Screen.'],
  unsupported: ['This browser can’t show notifications', 'Try ANVORA in Chrome, Edge, Firefox or Safari on a computer or Android phone.'],
};

function Notifications({ onBack }) {
  const [state, setState] = useState(notificationState);
  const [prefs, setLocalPrefs] = useState(getPrefs);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  // The person may change the permission in the browser's own settings while this screen is open.
  useEffect(() => {
    const refresh = () => setState(notificationState());
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    let perm;
    navigator.permissions?.query({ name: 'notifications' }).then((p) => { perm = p; p.onchange = refresh; }).catch(() => {});
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
      if (perm) perm.onchange = null;
    };
  }, []);

  const update = (next) => {
    setLocalPrefs(next);
    setPrefs(next);
  };

  const turnOn = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const result = await askPermission();
      setState(result);
      if (result === 'granted') {
        update({ ...prefs, tripReminders: true });
        await sendTest();
        setStatus({ type: 'success', text: 'Notifications are on. We sent you a test one.' });
      } else if (result === 'denied') {
        setStatus({ type: 'error', text: 'Your browser blocked notifications. See below for how to allow them.' });
      }
    } catch {
      setStatus({ type: 'error', text: 'Your browser didn’t let us ask. Try again, or allow notifications in its settings.' });
    } finally {
      setBusy(false);
    }
  };

  const test = async () => {
    setStatus(null);
    const ok = await sendTest();
    setStatus(ok ? { type: 'success', text: 'Test notification sent. If you don’t see it, check your device’s Focus or Do Not Disturb settings.' } : { type: 'error', text: 'The test notification couldn’t be shown.' });
  };

  const allowed = state === 'granted';
  const [heading, text] = STATE_TEXT[state] || STATE_TEXT.unsupported;
  const StateIcon = allowed ? BellRing : state === 'ios-home-screen' ? Smartphone : BellOff;

  return (
    <section aria-labelledby="notifications-heading">
      <div className="relative flex items-center justify-center">
        <button type="button" onClick={onBack} className="absolute left-0 grid size-10 place-items-center rounded-full text-ink-600 transition hover:bg-sand-100 dark:text-ink-200 dark:hover:bg-ink-800" aria-label="Back to my profile">
          <ChevronLeft className="size-5" />
        </button>
        <h2 id="notifications-heading" className="font-display text-2xl text-ink-900 dark:text-white">Notifications</h2>
      </div>

      <div className="mt-6 rounded-xl bg-sand-100 p-5 dark:bg-ink-800">
        <div className="flex items-start gap-3">
          <StateIcon className={`mt-0.5 size-6 shrink-0 ${allowed ? 'text-lagoon-600 dark:text-lagoon-300' : 'text-marigold-600 dark:text-marigold-300'}`} aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-medium text-ink-900 dark:text-white" role="status">{heading}</p>
            <p className="mt-1 text-sm text-ink-500 dark:text-ink-300">{text}</p>
          </div>
        </div>

        {state === 'default' && (
          <button type="button" onClick={turnOn} disabled={busy} className="btn-primary mt-4 w-full justify-center py-3">
            {busy ? <Spinner className="size-4" /> : <Bell className="size-4" />} Turn on notifications
          </button>
        )}
        {allowed && (
          <button type="button" onClick={test} className="btn-outline mt-4 w-full justify-center py-2">
            <BellRing className="size-4" /> Send a test notification
          </button>
        )}
        {state === 'denied' && (
          <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-ink-700 dark:text-ink-200">
            <li>Click the icon at the left of the address bar (a lock or sliders).</li>
            <li>Find <strong>Notifications</strong> and choose <strong>Allow</strong>.</li>
            <li>Reload ANVORA. On an Android phone, also check Settings › Apps › your browser › Notifications.</li>
          </ol>
        )}
        {state === 'ios-home-screen' && (
          <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-ink-700 dark:text-ink-200">
            <li>In Safari, tap the <strong>Share</strong> button, then <strong>Add to Home Screen</strong>.</li>
            <li>Open ANVORA from the new Home Screen icon and come back here.</li>
          </ol>
        )}
      </div>

      {status && <Alert type={status.type} className="mt-4">{status.text}</Alert>}

      <div className="mt-6 space-y-2">
        <div className="flex items-center gap-3 rounded-xl bg-sand-100 px-4 py-3 dark:bg-ink-800">
          <div className="min-w-0 flex-1">
            <p id="notify-trips" className="text-sm font-medium text-ink-800 dark:text-ink-100">Trip reminders</p>
            <p className="text-xs text-ink-500 dark:text-ink-400">Reminders about your saved trips.</p>
          </div>
          <Switch checked={allowed && prefs.tripReminders} onChange={(v) => update({ ...prefs, tripReminders: v })} labelledBy="notify-trips" disabled={!allowed} />
        </div>
        {REMINDERS.map((r) => (
          <div key={r.key} className="ml-4 flex items-center gap-3 rounded-xl bg-sand-100 px-4 py-3 dark:bg-ink-800">
            <div className="min-w-0 flex-1">
              <p id={`notify-${r.key}`} className="text-sm text-ink-800 dark:text-ink-100">{r.label}</p>
              <p className="text-xs text-ink-500 dark:text-ink-400">{r.hint}</p>
            </div>
            <Switch checked={allowed && prefs.tripReminders && prefs[r.key]} onChange={(v) => update({ ...prefs, [r.key]: v })} labelledBy={`notify-${r.key}`} disabled={!allowed || !prefs.tripReminders} />
          </div>
        ))}
      </div>

      <p className="mt-6 text-xs text-ink-500 dark:text-ink-400">
        Reminders show on this device when you open ANVORA, or while it’s open in a tab. They can’t reach you while ANVORA is closed. Your choices are kept on this device only.
      </p>
    </section>
  );
}

const PASSWORD_RULES = [
  { test: (p) => p.length >= 8, label: 'At least 8 characters' },
  { test: (p) => /[A-Za-z]/.test(p), label: 'A letter' },
  { test: (p) => /\d/.test(p), label: 'A number' },
];

function PasswordInput({ id, label, value, onChange, autoComplete, error, hint }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} htmlFor={id} error={error} hint={hint}>
      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          className={`input pr-10 ${error ? 'input-error' : ''}`}
          value={value}
          maxLength={72}
          autoComplete={autoComplete}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
        />
        <button type="button" onClick={() => setShow((s) => !s)} className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center text-ink-400 hover:text-ink-700 dark:hover:text-ink-200" aria-label={show ? 'Hide password' : 'Show password'}>
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </Field>
  );
}

function ChangePassword({ onBack }) {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ current: '', next: '', repeat: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
    setStatus(null);
  };

  const rulesOk = PASSWORD_RULES.every((r) => r.test(form.next));
  const repeatError = form.repeat && form.repeat !== form.next ? 'The two new passwords don’t match.' : '';

  const save = async (e) => {
    e.preventDefault();
    const local = {
      current: form.current ? '' : 'Enter your current password.',
      next: !rulesOk ? 'Your new password needs at least 8 characters, a letter and a number.' : form.next === form.current ? 'Choose a password different from your current one.' : '',
      repeat: form.repeat !== form.next ? 'The two new passwords don’t match.' : '',
    };
    if (Object.values(local).some(Boolean)) return setErrors(local);
    setSaving(true);
    try {
      const d = await api.auth.changePassword({ currentPassword: form.current, newPassword: form.next });
      tokenStore.set(d.token);
      setUser(d.user);
      setForm({ current: '', next: '', repeat: '' });
      setStatus({ type: 'success', text: 'Your password is changed. You stay signed in here, and any other device will need to sign in again with the new password.' });
    } catch (err) {
      const f = err.fieldErrors?.() || {};
      setErrors({ current: f.currentPassword || '', next: f.newPassword || '' });
      if (!f.currentPassword && !f.newPassword) setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <div className="relative flex items-center justify-center">
      <button type="button" onClick={onBack} className="absolute left-0 grid size-10 place-items-center rounded-full text-ink-600 transition hover:bg-sand-100 dark:text-ink-200 dark:hover:bg-ink-800" aria-label="Back to my profile">
        <ChevronLeft className="size-5" />
      </button>
      <h2 id="password-heading" className="font-display text-2xl text-ink-900 dark:text-white">Change password</h2>
    </div>
  );

  if (user.hasPassword === false) {
    return (
      <section aria-labelledby="password-heading">
        {header}
        <div className="mt-6 rounded-xl bg-sand-100 p-5 dark:bg-ink-800">
          <p className="font-medium text-ink-900 dark:text-white">You sign in with Google</p>
          <p className="mt-1 text-sm text-ink-500 dark:text-ink-300">
            Your account has no ANVORA password, so there is nothing to change here. Your Google account keeps you signed in, and you can change its password in your Google account settings.
          </p>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={save} noValidate aria-labelledby="password-heading">
      {header}
      <p className="mt-4 text-center text-sm text-ink-500 dark:text-ink-300">For {user.email}</p>
      <input type="email" autoComplete="username" value={user.email} readOnly hidden />

      <div className="mt-6 space-y-4">
        <PasswordInput id="pw-current" label="Current password" value={form.current} onChange={(v) => set('current', v)} autoComplete="current-password" error={errors.current} />
        <PasswordInput id="pw-new" label="New password" value={form.next} onChange={(v) => set('next', v)} autoComplete="new-password" error={errors.next} />
        <ul className="-mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label="Password needs">
          {PASSWORD_RULES.map((r) => {
            const ok = r.test(form.next);
            return (
              <li key={r.label} className={`flex items-center gap-1 ${ok ? 'text-lagoon-600 dark:text-lagoon-300' : 'text-ink-400'}`}>
                <Check className={`size-3.5 ${ok ? '' : 'opacity-30'}`} aria-hidden="true" /> {r.label}
              </li>
            );
          })}
        </ul>
        <PasswordInput id="pw-repeat" label="Repeat new password" value={form.repeat} onChange={(v) => set('repeat', v)} autoComplete="new-password" error={errors.repeat || repeatError} />
      </div>

      {status && <Alert type={status.type} className="mt-6">{status.text}</Alert>}

      <button type="submit" className="btn-primary mt-8 w-full justify-center py-3 text-base" disabled={saving}>
        {saving ? <Spinner className="size-4" /> : null} Change password
      </button>
      <p className="mt-4 text-center text-xs text-ink-400">
        Forgot your current password? Ask us on the <Link to="/contact" className="underline">contact page</Link>.
      </p>
    </form>
  );
}

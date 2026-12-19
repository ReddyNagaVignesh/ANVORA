import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Pencil, ChevronRight, ChevronLeft, Map as MapIcon, Bell, Languages, LifeBuoy, KeyRound, Moon, LogOut, Trash2, Lock, Check, ShieldCheck,
} from 'lucide-react';
import { Alert, Field, Spinner } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { api } from '../services/api.js';
import { INTERESTS } from '../config/modules.js';
import { Avatar, STYLES, fmt } from './DashboardOverview.jsx';

/**
 * "My profile": a menu screen (photo, name, email, a list of rows, log out) and an edit screen
 * (photo, name, surname, email, town, phone, travel style, interests, save).
 */
export default function ProfilePanel({ editing, onEdit, onBack, onTab, onSignOut, tripCount }) {
  return (
    <div className="mx-auto max-w-xl">
      {editing ? <EditProfile onBack={onBack} /> : <ProfileMenu onEdit={onEdit} onTab={onTab} onSignOut={onSignOut} tripCount={tripCount} />}
    </div>
  );
}

function ProfileMenu({ onEdit, onTab, onSignOut, tripCount }) {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';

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
        <MenuRow icon={Bell} label="Notifications" soon />
        <MenuRow icon={Languages} label="Language" detail="Language assistant" to="/phrases" />
        <MenuRow icon={LifeBuoy} label="Help center" to="/contact" />
        <MenuRow icon={KeyRound} label="Change password" soon />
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

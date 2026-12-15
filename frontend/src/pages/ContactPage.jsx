import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader, Field, Alert, Spinner } from '../components/ui.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useAuth } from '../context/AuthContext.jsx';
import { api, ApiError } from '../services/api.js';

const TOPICS = [
  ['general', 'A question'],
  ['feedback', 'Feedback'],
  ['bug', 'Something isn’t working'],
  ['destination', 'Suggest a destination or correction'],
  ['partnership', 'Working together'],
];

export default function ContactPage() {
  useDocumentTitle('Contact');
  const { user } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', topic: 'general', message: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [serverError, setServerError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Please enter your name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Please enter a valid email address.';
    if (form.message.trim().length < 10) errs.message = 'Please write at least a sentence (10 characters).';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setStatus('sending');
    setServerError('');
    try {
      await api.contact(form);
      setStatus('sent');
    } catch (err) {
      setStatus('idle');
      if (err instanceof ApiError && err.details) setErrors(err.fieldErrors());
      setServerError(err.message);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Contact" title="Write to us" subtitle="Questions, corrections, ideas for new destinations. Every message is read by a person." />

      <div className="container-page grid gap-14 py-12 lg:grid-cols-[1.3fr_1fr]">
        {status === 'sent' ? (
          <div data-reveal>
            <p className="font-display text-4xl text-ink-900 dark:text-white">Thank you, {form.name.split(' ')[0]}.</p>
            <p className="mt-3 text-lg text-ink-600 dark:text-ink-300">Your message is in. If it needs a reply, we’ll write to {form.email}.</p>
            <Link to="/" className="btn-outline mt-8">Back to the home page</Link>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-5" aria-label="Contact form">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Your name" htmlFor="c-name" error={errors.name}>
                <input id="c-name" value={form.name} onChange={set('name')} maxLength={80} autoComplete="name" className={`input ${errors.name ? 'input-error' : ''}`} />
              </Field>
              <Field label="Email" htmlFor="c-email" error={errors.email}>
                <input id="c-email" type="email" value={form.email} onChange={set('email')} maxLength={254} autoComplete="email" className={`input ${errors.email ? 'input-error' : ''}`} />
              </Field>
            </div>
            <fieldset>
              <legend className="label">What’s it about?</legend>
              <div className="flex flex-wrap gap-2">
                {TOPICS.map(([k, label]) => (
                  <button key={k} type="button" onClick={() => setForm((f) => ({ ...f, topic: k }))} className={`chip ${form.topic === k ? 'chip-active' : ''}`} aria-pressed={form.topic === k}>{label}</button>
                ))}
              </div>
            </fieldset>
            <Field label="Message" htmlFor="c-msg" error={errors.message} hint={`${form.message.length} / 4000`}>
              <textarea id="c-msg" rows={7} value={form.message} onChange={set('message')} maxLength={4000} className={`input resize-y ${errors.message ? 'input-error' : ''}`} />
            </Field>
            {serverError && !Object.keys(errors).length && <Alert type="error">{serverError}</Alert>}
            <button type="submit" disabled={status === 'sending'} className="btn-primary nudge">
              {status === 'sending' ? <><Spinner className="size-4" /> Sending…</> : <>Send message <span className="arrow">→</span></>}
            </button>
          </form>
        )}

        <aside className="space-y-6 text-ink-600 dark:text-ink-300" data-reveal data-delay="150">
          <div className="border-l-2 border-red-700 pl-4">
            <p className="font-medium text-ink-900 dark:text-white">In an emergency, don’t write to us.</p>
            <p className="mt-1">Call <a href="tel:112" className="font-mono text-red-700 dark:text-red-400">112</a>, or the tourist helpline <a href="tel:1363" className="font-mono">1363</a>.</p>
          </div>
          <div>
            <p className="font-medium text-ink-900 dark:text-white">Correcting a place?</p>
            <p className="mt-1">Hotels, restaurants and hidden gems come from OpenStreetMap. You can fix them for everyone at <a href="https://www.openstreetmap.org" target="_blank" rel="noreferrer" className="link-draw text-marigold-600 dark:text-marigold-300">openstreetmap.org</a>, and the change shows up here within a week.</p>
          </div>
        </aside>
      </div>
    </>
  );
}

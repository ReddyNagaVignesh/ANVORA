import { useEffect, useState } from 'react';
import { Volume2, Copy, Check } from 'lucide-react';
import { PageHeader, Alert, Spinner } from '../components/ui.jsx';
import { DestinationSelect, useDestinationParam } from '../components/guide.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';

/** Voices the browser has installed, refreshed when the list loads (Chrome loads it late). */
function useVoices() {
  const [voices, setVoices] = useState([]);
  useEffect(() => {
    if (!('speechSynthesis' in window)) return undefined;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener('voiceschanged', load);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load);
  }, []);
  return voices;
}

export default function PhrasesPage() {
  useDocumentTitle('Language assistant');
  const { slug, setSlug, destination, destinations } = useDestinationParam('jaipur');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [lang, setLang] = useState(null);
  const [copied, setCopied] = useState(null);
  const voices = useVoices();

  useEffect(() => {
    api
      .phrases(slug)
      .then((d) => {
        setData(d);
        setLang(d.languages[0].code);
      })
      .catch((e) => setError(e.message));
  }, [slug]);

  const language = data?.languages.find((l) => l.code === lang);
  const voice = language && voices.find((v) => v.lang?.toLowerCase().replace('_', '-').startsWith(language.speech.toLowerCase()));

  const speak = (text) => {
    if (!voice) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = language.speech;
    u.rate = 0.85;
    window.speechSynthesis.speak(u);
  };
  const copy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };

  return (
    <>
      <PageHeader eyebrow="Language assistant" title="A few words go a long way" subtitle="Everyday phrases in nine Indian languages, in their own script with an easy pronunciation guide. Show the screen, or press play if your device has the voice.">
        <div className="mt-6"><DestinationSelect value={slug} onChange={setSlug} destinations={destinations} label="Where are you going?" /></div>
      </PageHeader>

      <div className="container-page py-10">
        {error && <Alert type="error">{error}</Alert>}
        {!data && !error && <div className="grid min-h-64 place-items-center"><Spinner className="size-7 text-marigold-500" /></div>}

        {data && language && (
          <>
            {data.note && <p className="mb-6 max-w-3xl border-l-2 border-marigold-500 pl-4 text-ink-700 dark:text-ink-200">{data.note}</p>}

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Language">
              {data.languages.map((l) => (
                <button key={l.code} type="button" role="tab" aria-selected={lang === l.code} onClick={() => setLang(l.code)} className={`chip ${lang === l.code ? 'chip-active' : ''}`}>
                  <span className="font-display">{l.native}</span> <span className="text-xs opacity-75">{l.name}</span>
                  {data.recommended.includes(l.code) && <span className="text-marigold-500" title={`Spoken in ${destination?.name}`}>✦</span>}
                </button>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-ink-900 pb-3 dark:border-ink-300">
              <h2 className="text-4xl text-ink-900 dark:text-white">{language.name} <span className="accent-italic">{language.native}</span></h2>
              <p className="text-sm text-ink-500">Spoken in {language.spokenIn}.</p>
            </div>
            {!voice && (
              <p className="mt-3 text-sm text-ink-500">Your browser doesn’t have a {language.name} voice installed, so audio is off. The pronunciation guide below works everywhere.</p>
            )}

            <ul className="mt-2 grid gap-x-10 md:grid-cols-2">
              {data.phrases.map(({ key, english }, i) => {
                const [script, roman] = language.phrases[key];
                return (
                  <li key={`${lang}-${key}`} className="group flex items-center gap-4 border-b border-sand-300 py-4 dark:border-ink-800" data-reveal="fade" data-delay={(i % 6) * 40}>
                    <div className="min-w-0 flex-1">
                      <p className="small-caps text-xs text-ink-500">{english}</p>
                      <p className="mt-0.5 text-2xl leading-snug text-ink-900 dark:text-white" lang={language.code}>{script}</p>
                      <p className="font-display text-lg text-marigold-600 italic dark:text-marigold-300">{roman}</p>
                    </div>
                    <div className="flex shrink-0 gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                      <button type="button" onClick={() => speak(script)} disabled={!voice} className="grid size-10 place-items-center hover:bg-sand-100 disabled:opacity-30 dark:hover:bg-ink-800" aria-label={`Play “${english}” in ${language.name}`}>
                        <Volume2 className="size-5" />
                      </button>
                      <button type="button" onClick={() => copy(key, script)} className="grid size-10 place-items-center hover:bg-sand-100 dark:hover:bg-ink-800" aria-label="Copy">
                        {copied === key ? <Check className="size-5 text-emerald-600" /> : <Copy className="size-4" />}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-xs text-ink-400">Pronunciation is a simple guide: “aa” as in father, “ee” as in see, “th” and “dh” are soft, as in Spanish. English is widely used in cities, stations and hotels.</p>
          </>
        )}
      </div>
    </>
  );
}

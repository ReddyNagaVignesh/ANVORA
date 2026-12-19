import { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, Copy, Check, Search, Mic, MicOff, ArrowLeftRight, Languages, Maximize2, X, BookOpen, Globe2, Phone } from 'lucide-react';
import { PageHeader, Alert, Spinner } from '../components/ui.jsx';
import { DestinationSelect, useDestinationParam } from '../components/guide.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';

const ENGLISH = { code: 'en', name: 'English', native: 'English', speech: 'en-IN' };
const QUICK = ['Where is the nearest ATM?', 'Is this water safe to drink?', 'Please take me to this address', 'What time does the temple open?'];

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

/** The installed voice for a BCP-47 code such as "te-IN", or any voice of that language. */
function voiceFor(voices, speech) {
  if (!speech) return null;
  const want = speech.toLowerCase();
  const base = want.split('-')[0];
  const norm = (v) => (v.lang || '').toLowerCase().replace('_', '-');
  return voices.find((v) => norm(v).startsWith(want)) || voices.find((v) => norm(v).split('-')[0] === base) || null;
}

function speakWith(voice, speech, text) {
  if (!voice || !text) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = speech;
  u.rate = 0.85;
  window.speechSynthesis.speak(u);
}

function useCopy() {
  const [copied, setCopied] = useState(null);
  const copy = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };
  return [copied, copy];
}

const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

/** Voice typing with the browser's own speech service. */
function useListen(onText) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const rec = useRef(null);
  const start = (speech) => {
    if (!Recognition) return;
    setError('');
    const r = new Recognition();
    r.lang = speech;
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.onresult = (e) => onText(Array.from(e.results).map((x) => x[0].transcript).join(' '));
    r.onerror = (e) =>
      setError(
        e.error === 'not-allowed' ? 'Microphone permission was not given.'
          : e.error === 'language-not-supported' ? 'Your browser can’t listen in this language yet. Please type instead.'
            : e.error === 'no-speech' ? 'I didn’t hear anything. Try again closer to the phone.'
              : 'Voice typing stopped. Please try again or type instead.'
      );
    r.onend = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  };
  const stop = () => rec.current?.stop();
  useEffect(() => () => rec.current?.abort(), []);
  return { supported: Boolean(Recognition), listening, error, start, stop };
}

function useEscape(active, onClose) {
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, onClose]);
}

/** Full-screen card to show a phrase to a driver, shopkeeper or anyone nearby. */
function ShowCard({ item, onClose }) {
  useEscape(Boolean(item), onClose);
  if (!item) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink-950/80 p-4" role="dialog" aria-modal="true" aria-label="Show this phrase" onClick={onClose}>
      <div className="relative w-full max-w-3xl bg-sand-50 p-8 text-center shadow-2xl sm:p-12 dark:bg-ink-900" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} className="absolute top-3 right-3 grid size-10 place-items-center hover:bg-sand-200 dark:hover:bg-ink-800" aria-label="Close">
          <X className="size-5" />
        </button>
        <p className="small-caps text-sm text-ink-500">{item.languageName}</p>
        <p className="mt-4 text-5xl leading-tight break-words text-ink-900 sm:text-7xl dark:text-white" lang={item.lang} dir={item.rtl ? 'rtl' : undefined}>{item.script}</p>
        {item.roman && <p className="mt-4 font-display text-2xl text-marigold-600 italic dark:text-marigold-300">{item.roman}</p>}
        <p className="mt-6 border-t border-sand-300 pt-4 text-xl text-ink-700 dark:border-ink-700 dark:text-ink-200">
          <span className="small-caps text-sm text-ink-500">English meaning · </span>{item.english}
        </p>
      </div>
    </div>
  );
}

/** Every language's version of one phrase, side by side. */
function CompareCard({ phrase, languages, onClose, onShow }) {
  useEscape(Boolean(phrase), onClose);
  if (!phrase) return null;
  const rows = languages.filter((l) => l.phrases[phrase.key]);
  return (
    <div className="fixed inset-0 z-50 flex justify-center overflow-y-auto bg-ink-950/80 p-4" role="dialog" aria-modal="true" aria-label={`“${phrase.english}” in every language`} onClick={onClose}>
      <div className="relative my-auto w-full max-w-2xl bg-sand-50 p-6 shadow-2xl sm:p-8 dark:bg-ink-900" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} className="absolute top-3 right-3 grid size-10 place-items-center hover:bg-sand-200 dark:hover:bg-ink-800" aria-label="Close">
          <X className="size-5" />
        </button>
        <p className="eyebrow">In every language</p>
        <h2 className="pr-10 text-3xl text-ink-900 dark:text-white">“{phrase.english}”</h2>
        <p className="mt-1 text-sm text-ink-500">{rows.length} of {languages.length} languages have this phrase. Tap one to show it big.</p>
        <ul className="mt-4 divide-y divide-sand-300 dark:divide-ink-800">
          {rows.map((l) => {
            const [script, roman] = l.phrases[phrase.key];
            return (
              <li key={l.code}>
                <button type="button" className="flex w-full items-baseline gap-4 py-3 text-left hover:bg-sand-100 dark:hover:bg-ink-800" onClick={() => onShow({ script, roman, english: phrase.english, languageName: l.name, lang: l.code, rtl: l.rtl })}>
                  <span className="w-24 shrink-0 text-sm text-ink-500">{l.name}{l.draft && <span className="ml-1 text-amber-700 dark:text-amber-400" title="Draft">*</span>}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xl text-ink-900 dark:text-white" lang={l.code} dir={l.rtl ? 'rtl' : undefined}>{script}</span>
                    <span className="block font-display text-marigold-600 italic dark:text-marigold-300">{roman}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {rows.some((l) => l.draft) && <p className="mt-3 text-xs text-ink-500">* Draft: please check with a local speaker.</p>}
      </div>
    </div>
  );
}

/** Word-by-word English meanings from the translator. */
function WordTable({ words, rtl, lang }) {
  if (!words?.length) return null;
  return (
    <div className="mt-4">
      <p className="small-caps text-xs text-ink-500">Word by word</p>
      <ul className="mt-2 flex flex-wrap gap-2" dir={rtl ? 'rtl' : undefined}>
        {words.map((w, i) => (
          <li key={`${w.word}-${i}`} className="border border-sand-300 bg-white/70 px-3 py-2 dark:border-ink-700 dark:bg-ink-900/60" dir="ltr">
            <span className="block text-lg text-ink-900 dark:text-white" lang={lang}>{w.word}</span>
            {w.pronunciation && <span className="block font-display text-sm text-marigold-600 italic dark:text-marigold-300">{w.pronunciation}</span>}
            <span className="block text-sm text-ink-600 dark:text-ink-300">{w.meaning}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Translator({ language, available, voices, onShow }) {
  const [toEnglish, setToEnglish] = useState(false);
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, copy] = useCopy();
  const listen = useListen(setText);
  const from = toEnglish ? language : ENGLISH;
  const to = toEnglish ? ENGLISH : language;

  useEffect(() => {
    setResult(null);
    setError('');
  }, [language.code, toEnglish]);

  const run = async (value = text) => {
    const t = value.trim();
    if (!t) return;
    setBusy(true);
    setError('');
    try {
      setResult({ ...(await api.translate({ text: t, from: from.code, to: to.code })), asked: t });
    } catch (e) {
      setResult(null);
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const outVoice = voiceFor(voices, to.speech);

  return (
    <section className="card mt-8 p-5 sm:p-6" aria-labelledby="translator-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="translator-title" className="flex items-center gap-2 text-2xl text-ink-900 dark:text-white"><Languages className="size-6 text-marigold-500" /> Translate anything</h2>
        <button type="button" onClick={() => setToEnglish((v) => !v)} className="btn-outline px-3 py-1.5 text-sm" aria-label={`Swap: now ${from.name} to ${to.name}`}>
          <span>{from.name}</span> <ArrowLeftRight className="size-4" /> <span>{to.name}</span>
        </button>
      </div>
      <p className="mt-1 text-sm text-ink-500">
        {toEnglish
          ? `Type or speak ${language.name} you saw or heard, and get the English meaning of the whole sentence and of each word.`
          : `Type what you want to say in English. You get it in ${language.name} script, how to say it, and what each word means.`}
      </p>

      {!available && (
        <Alert type="info" className="mt-4">The free AI translator isn’t switched on right now. Sentences that match a phrase below still translate, and every phrase below works.</Alert>
      )}

      <form className="mt-4" onSubmit={(e) => { e.preventDefault(); run(); }}>
        <label htmlFor="translate-text" className="sr-only">Text to translate from {from.name}</label>
        <div className="relative">
          <textarea
            id="translate-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); run(); } }}
            maxLength={500}
            rows={2}
            dir={from.rtl ? 'rtl' : undefined}
            lang={from.code}
            placeholder={toEnglish ? `Type or paste ${language.name} here, in its script or in English letters` : 'For example: Is there a vegetarian restaurant near here?'}
            className="input min-h-20 resize-y pr-12 text-lg"
          />
          {listen.supported && (
            <button
              type="button"
              onClick={() => (listen.listening ? listen.stop() : listen.start(from.speech))}
              className={`absolute top-2 right-2 grid size-9 place-items-center ${listen.listening ? 'bg-marigold-500 text-white' : 'hover:bg-sand-100 dark:hover:bg-ink-800'}`}
              aria-label={listen.listening ? 'Stop listening' : `Speak in ${from.name}`}
              title={listen.listening ? 'Stop listening' : `Speak in ${from.name}`}
            >
              {listen.listening ? <MicOff className="size-5" /> : <Mic className="size-5" />}
            </button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="submit" className="btn-accent" disabled={busy || !text.trim()}>
            {busy ? <Spinner className="size-4" /> : <Languages className="size-4" />} Translate
          </button>
          {!toEnglish && QUICK.map((q) => (
            <button key={q} type="button" className="chip text-xs" disabled={busy} onClick={() => { setText(q); run(q); }}>{q}</button>
          ))}
        </div>
        {listen.error && <p className="mt-2 text-sm text-marigold-700 dark:text-marigold-300">{listen.error}</p>}
        {listen.supported && <p className="mt-2 text-xs text-ink-400">The microphone uses your browser’s own voice typing service, which may not know every language.</p>}
      </form>

      {error && <Alert type="error" className="mt-4">{error}</Alert>}

      {result && (
        <div className="mt-5 border-t border-sand-300 pt-5 dark:border-ink-700" aria-live="polite">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="small-caps text-xs text-ink-500">{to.name}</p>
              <p className="mt-1 text-3xl leading-snug break-words text-ink-900 dark:text-white" lang={to.code} dir={to.rtl ? 'rtl' : undefined}>{result.translation}</p>
              {result.pronunciation && (
                <p className="mt-1 font-display text-lg text-marigold-600 italic dark:text-marigold-300">
                  {toEnglish && <span className="text-sm text-ink-500 not-italic">Said as: </span>}{result.pronunciation}
                </p>
              )}
              {result.meaning && result.meaning !== result.translation && (
                <p className="mt-2 text-ink-700 dark:text-ink-200"><span className="small-caps text-xs text-ink-500">English meaning · </span>{result.meaning}</p>
              )}
            </div>
            <div className="flex shrink-0 gap-1">
              <button type="button" onClick={() => speakWith(outVoice, to.speech, result.translation)} disabled={!outVoice} className="grid size-10 place-items-center hover:bg-sand-100 disabled:opacity-30 dark:hover:bg-ink-800" aria-label="Play translation">
                <Volume2 className="size-5" />
              </button>
              <button type="button" onClick={() => copy('t', result.translation)} className="grid size-10 place-items-center hover:bg-sand-100 dark:hover:bg-ink-800" aria-label="Copy translation">
                {copied === 't' ? <Check className="size-5 text-emerald-600" /> : <Copy className="size-4" />}
              </button>
              {!toEnglish && (
                <button type="button" onClick={() => onShow({ script: result.translation, roman: result.pronunciation, english: result.asked, languageName: to.name, lang: to.code, rtl: to.rtl })} className="grid size-10 place-items-center hover:bg-sand-100 dark:hover:bg-ink-800" aria-label="Show it big">
                  <Maximize2 className="size-4" />
                </button>
              )}
            </div>
          </div>
          <WordTable words={result.words} rtl={language.rtl} lang={language.code} />
          {result.note && <p className="mt-4 border-l-2 border-marigold-500 pl-3 text-sm text-ink-700 dark:text-ink-200">{result.note}</p>}
          <p className="mt-4 text-xs text-ink-400">
            {result.source === 'phrasebook'
              ? 'From the ANVORA phrasebook below.'
              : `AI translation by ${result.provider || 'a free AI service'}. It can make mistakes, especially in less common languages, so keep sentences simple and check anything important with a local.`}
          </p>
        </div>
      )}
    </section>
  );
}

/** Asks the translator for the English meaning of each word in a phrasebook phrase. */
function PhraseWords({ language, script }) {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    let live = true;
    setState({ loading: true });
    api
      .translate({ text: script.replace(/…/g, '').trim(), from: language.code, to: 'en' })
      .then((r) => live && setState({ words: r.words, note: r.note }))
      .catch((e) => live && setState({ error: e.message }));
    return () => {
      live = false;
    };
  }, [language.code, script]);
  if (state.loading) return <p className="mt-2 flex items-center gap-2 text-sm text-ink-500"><Spinner className="size-4" /> Finding the meaning of each word…</p>;
  if (state.error) return <p className="mt-2 text-sm text-marigold-700 dark:text-marigold-300">{state.error}</p>;
  if (!state.words?.length) return <p className="mt-2 text-sm text-ink-500">No word-by-word meaning for this one.</p>;
  return (
    <div className="pb-1">
      <WordTable words={state.words} rtl={language.rtl} lang={language.code} />
      {state.note && <p className="mt-2 text-sm text-ink-600 dark:text-ink-300">{state.note}</p>}
      <p className="mt-2 text-xs text-ink-400">Word meanings by AI. They can make mistakes.</p>
    </div>
  );
}

export default function PhrasesPage() {
  useDocumentTitle('Language assistant');
  const { slug, setSlug, destination, destinations } = useDestinationParam('jaipur');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [lang, setLang] = useState(null);
  const [langQuery, setLangQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(null); // phrase key showing word meanings
  const [show, setShow] = useState(null);
  const [compare, setCompare] = useState(null);
  const [copied, copy] = useCopy();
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

  useEffect(() => setOpen(null), [lang]);

  const language = data?.languages.find((l) => l.code === lang);
  const voice = language && voiceFor(voices, language.speech);

  const shownLanguages = useMemo(() => {
    if (!data) return [];
    const q = langQuery.trim().toLowerCase();
    return q ? data.languages.filter((l) => [l.name, l.native, l.spokenIn, l.script].some((s) => s.toLowerCase().includes(q))) : data.languages;
  }, [data, langQuery]);

  const counts = useMemo(() => {
    const out = { all: 0 };
    if (!data || !language) return out;
    for (const p of data.phrases) {
      if (!language.phrases[p.key]) continue;
      out.all += 1;
      out[p.category] = (out[p.category] || 0) + 1;
    }
    return out;
  }, [data, language]);

  const activeCategory = counts[category] ? category : 'all';
  const phrases = useMemo(() => {
    if (!data || !language) return [];
    const q = query.trim().toLowerCase();
    return data.phrases.filter(({ key, english, category: c }) => {
      const p = language.phrases[key];
      if (!p) return false;
      if (activeCategory !== 'all' && c !== activeCategory) return false;
      return !q || [english, p[0], p[1]].some((s) => s.toLowerCase().includes(q));
    });
  }, [data, language, activeCategory, query]);

  return (
    <>
      <PageHeader
        eyebrow="Language assistant"
        title="Speak a little of every Indian language"
        subtitle="Travel phrases in all 22 of India’s scheduled languages, each in its own script with an easy pronunciation and its English meaning. Translate anything else, hear it, or show it big on your screen."
      >
        <div className="mt-6"><DestinationSelect value={slug} onChange={setSlug} destinations={destinations} label="Where are you going?" /></div>
      </PageHeader>

      <div className="container-page py-10">
        {error && <Alert type="error">{error}</Alert>}
        {!data && !error && <div className="grid min-h-64 place-items-center"><Spinner className="size-7 text-marigold-500" /></div>}

        {data && language && (
          <>
            {data.note && <p className="mb-6 max-w-3xl border-l-2 border-marigold-500 pl-4 text-ink-700 dark:text-ink-200">{data.note}</p>}

            <div className="flex flex-wrap items-end justify-between gap-3">
              <p className="small-caps text-sm text-ink-500">
                Choose a language · {data.languages.length} languages{data.recommended.length > 0 && <> · <span className="text-marigold-500">✦</span> spoken in {destination?.name}</>}
              </p>
              <label className="relative w-full sm:w-64">
                <span className="sr-only">Find a language</span>
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
                <input value={langQuery} onChange={(e) => setLangQuery(e.target.value)} placeholder="Find a language or state" className="input py-2 pl-9 text-sm" />
              </label>
            </div>
            <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&>*]:shrink-0" role="tablist" aria-label="Language">
              {shownLanguages.map((l) => (
                <button key={l.code} type="button" role="tab" aria-selected={lang === l.code} onClick={() => setLang(l.code)} className={`chip ${lang === l.code ? 'chip-active' : ''}`}>
                  <span className="font-display" lang={l.code}>{l.native}</span> <span className="text-xs opacity-75">{l.name}</span>
                  {data.recommended.includes(l.code) && <span className="text-marigold-500" title={`Spoken in ${destination?.name}`}>✦</span>}
                </button>
              ))}
              {shownLanguages.length === 0 && <p className="text-sm text-ink-500">No language matches “{langQuery}”.</p>}
            </div>

            <div className="mt-8 flex flex-wrap items-baseline justify-between gap-2 border-b border-ink-900 pb-3 dark:border-ink-300">
              <h2 className="text-4xl text-ink-900 dark:text-white">
                {language.name} <span className="accent-italic" lang={language.code}>{language.native}</span>
              </h2>
              <p className="text-sm text-ink-500">{language.script} script · {counts.all} phrases</p>
            </div>
            <p className="mt-3 text-ink-700 dark:text-ink-200">Spoken in {language.spokenIn}.</p>
            {language.draft && (
              <p className="mt-3 border-l-2 border-amber-500 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                Draft: these {language.name} words haven’t been checked against a reliable source yet, so please confirm them with a local speaker. Hindi or English is usually understood too.
              </p>
            )}
            {language.level === 'starter' && !language.draft && (
              <p className="mt-3 text-sm text-ink-500">A starter set of the most useful words. Use the translator below for anything else.</p>
            )}
            {!voice && <p className="mt-2 text-sm text-ink-500">Your browser doesn’t have a {language.name} voice installed, so audio is off. The pronunciation guide works everywhere.</p>}

            <Translator language={language} available={data.translator} voices={voices} onShow={setShow} />

            <section className="mt-10" aria-labelledby="phrasebook-title">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="phrasebook-title" className="flex items-center gap-2 text-2xl text-ink-900 dark:text-white"><BookOpen className="size-6 text-marigold-500" /> Phrasebook</h2>
                <label className="relative w-full sm:w-72">
                  <span className="sr-only">Search phrases</span>
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search: water, bus, how much…" className="input py-2 pl-9 text-sm" />
                </label>
              </div>
              <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&>*]:shrink-0" role="tablist" aria-label="Category">
                {[{ key: 'all', label: 'All' }, ...data.categories].filter((c) => counts[c.key]).map((c) => (
                  <button key={c.key} type="button" role="tab" aria-selected={activeCategory === c.key} onClick={() => setCategory(c.key)} className={`chip text-sm ${activeCategory === c.key ? 'chip-active' : ''}`}>
                    {c.label} <span className="text-xs opacity-70">{counts[c.key]}</span>
                  </button>
                ))}
              </div>

              {activeCategory === 'emergency' && (
                <p className="mt-4 flex items-center gap-2 border-l-2 border-red-600 pl-3 text-sm text-ink-700 dark:text-ink-200">
                  <Phone className="size-4 text-red-600" /> In an emergency anywhere in India, call <a href="tel:112" className="font-semibold underline">112</a>.
                </p>
              )}

              {phrases.length === 0 && (
                <p className="mt-6 text-ink-500">No {language.name} phrase matches “{query}”. Try the translator above for anything else.</p>
              )}

              <ul className="mt-2 grid gap-x-10 md:grid-cols-2">
                {phrases.map(({ key, english }) => {
                  const [script, roman] = language.phrases[key];
                  const isOpen = open === key;
                  return (
                    <li key={`${lang}-${key}`} className="group border-b border-sand-300 py-4 dark:border-ink-800">
                      <div className="flex items-center gap-4">
                        <div className="min-w-0 flex-1">
                          <p className="text-base font-medium text-ink-800 dark:text-ink-100">{english}</p>
                          <p className="mt-0.5 text-2xl leading-snug text-ink-900 dark:text-white" lang={language.code} dir={language.rtl ? 'rtl' : undefined}>{script}</p>
                          <p className="font-display text-lg text-marigold-600 italic dark:text-marigold-300">{roman}</p>
                        </div>
                        <div className="grid shrink-0 grid-cols-2 gap-1 opacity-70 transition-opacity group-hover:opacity-100 sm:flex">
                          <button type="button" onClick={() => speakWith(voice, language.speech, script)} disabled={!voice} className="grid size-9 place-items-center hover:bg-sand-100 disabled:opacity-30 dark:hover:bg-ink-800" aria-label={`Play “${english}” in ${language.name}`} title="Play">
                            <Volume2 className="size-5" />
                          </button>
                          <button type="button" onClick={() => copy(key, script)} className="grid size-9 place-items-center hover:bg-sand-100 dark:hover:bg-ink-800" aria-label="Copy" title="Copy">
                            {copied === key ? <Check className="size-5 text-emerald-600" /> : <Copy className="size-4" />}
                          </button>
                          <button type="button" onClick={() => setShow({ script, roman, english, languageName: language.name, lang: language.code, rtl: language.rtl })} className="grid size-9 place-items-center hover:bg-sand-100 dark:hover:bg-ink-800" aria-label={`Show “${english}” big`} title="Show it big">
                            <Maximize2 className="size-4" />
                          </button>
                          <button type="button" onClick={() => setCompare({ key, english })} className="grid size-9 place-items-center hover:bg-sand-100 dark:hover:bg-ink-800" aria-label={`“${english}” in every language`} title="In every language">
                            <Globe2 className="size-4" />
                          </button>
                        </div>
                      </div>
                      {data.translator && !/^n\d+$/.test(key) && script.trim().includes(' ') && (
                        <button type="button" onClick={() => setOpen(isOpen ? null : key)} className="mt-1 text-sm text-lagoon-700 underline-offset-2 hover:underline dark:text-lagoon-300" aria-expanded={isOpen}>
                          {isOpen ? 'Hide word meanings' : 'What does each word mean?'}
                        </button>
                      )}
                      {isOpen && <PhraseWords language={language} script={script} />}
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className="mt-8 space-y-2 text-xs text-ink-400">
              <p>Pronunciation is a simple guide: “aa” as in father, “ee” as in see, “th” and “dh” are soft, as in Spanish. “…” marks where to say a place or name.</p>
              <p>
                These phrases were written with AI help and have not been checked by a native speaker of every language. Languages marked Draft need the most care.
                English is widely used in cities, stations and hotels, and Hindi is understood across much of India.
              </p>
            </div>
          </>
        )}
      </div>

      <ShowCard item={show} onClose={() => setShow(null)} />
      {data && <CompareCard phrase={compare} languages={data.languages} onClose={() => setCompare(null)} onShow={(item) => { setCompare(null); setShow(item); }} />}
    </>
  );
}

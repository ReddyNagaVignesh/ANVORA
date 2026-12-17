import { Fragment, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, RotateCcw } from 'lucide-react';
import { PageHeader, Alert, Spinner } from '../components/ui.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';

const STORAGE = 'atp-assistant';
const STARTERS = [
  'Where should I go in February for beaches?',
  'Best time to visit Leh Ladakh',
  'What should I eat in Amritsar?',
  'How much does 3 days in Udaipur cost?',
  'Things to do in Hampi',
  'Is Varanasi safe? Emergency numbers?',
];

/** Turns stray markdown from the model ("- " bullets, "# " headings, "1. " lists) into the page's plain style. */
const tidy = (line) =>
  line
    .replace(/^\s*#{1,6}\s+(.*)$/, '**$1**')
    .replace(/^\s*[-*]\s+/, '• ')
    .replace(/^\s*\d+[.)]\s+/, (m) => `• ${m.trim()} `);

/** Renders **bold** and "•" bullet lines from the assistant's plain-text answers. */
function Rich({ text }) {
  return text.split('\n').map(tidy).map((line, i) => {
    const bits = line.split(/(\*\*[^*]+\*\*)/g).map((b, j) =>
      b.startsWith('**') ? <strong key={j} className="font-semibold text-ink-900 dark:text-white">{b.slice(2, -2)}</strong> : <Fragment key={j}>{b}</Fragment>
    );
    if (!line.trim()) return <div key={i} className="h-3" />;
    return line.trim().startsWith('•') ? (
      <p key={i} className="pl-4 -indent-4">{bits}</p>
    ) : (
      <p key={i}>{bits}</p>
    );
  });
}

export default function AssistantPage() {
  useDocumentTitle('Travel assistant');
  const [messages, setMessages] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE)) || [];
    } catch {
      return [];
    }
  });
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState(null);
  const endRef = useRef(null);

  useEffect(() => {
    sessionStorage.setItem(STORAGE, JSON.stringify(messages.slice(-30)));
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  useEffect(() => {
    api.assistantStatus().then(setMode).catch(() => setMode({ mode: 'unknown' }));
  }, []);

  const send = async (text) => {
    const content = text.trim();
    if (!content || busy) return;
    const next = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setBusy(true);
    setError('');
    try {
      const d = await api.assistant(next.map(({ role, content: c }) => ({ role, content: c })));
      setMessages([
        ...next,
        { role: 'assistant', content: d.reply, source: d.source, provider: d.provider, providerLabel: d.providerLabel, notice: d.notice, suggestions: d.suggestions, destination: d.destination },
      ]);
    } catch (e) {
      setError(e.message);
      setMessages(messages);
      setInput(content);
    } finally {
      setBusy(false);
    }
  };

  const last = messages.at(-1);

  return (
    <>
      <PageHeader
        eyebrow="Assistant"
        title="Ask about travelling in India"
        subtitle={
          mode?.mode === 'live'
            ? `Chat with ${mode.label} about travelling anywhere in India: where to go, best times, food, costs, getting around and safety. It draws on this site’s guide to ${mode.destinations} destinations. Check fees and timings with the official source before you go.`
            : mode?.mode === 'guide'
              ? `The AI chat isn’t switched on yet, so for now answers come from this site’s destination guide: best times, food, costs, sights and safety for all ${mode.destinations} places.`
              : 'Ask about where to go, best times, food, costs, getting around and safety in India.'
        }
      />

      <div className="container-page max-w-3xl py-10">
        {messages.length === 0 ? (
          <div>
            <p className="font-display text-2xl text-ink-700 italic dark:text-ink-200">Try one of these:</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {STARTERS.map((s, i) => (
                <button key={s} type="button" onClick={() => send(s)} className="lift-print card px-4 py-3 text-left text-ink-800 dark:text-ink-100" data-reveal data-delay={i * 60}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ol className="space-y-8">
            {messages.map((m, i) => (
              <li key={i} className={m.role === 'user' ? 'flex justify-end' : ''}>
                {m.role === 'user' ? (
                  <p className="max-w-[80%] bg-ink-900 px-4 py-2.5 text-sand-50 dark:bg-sand-100 dark:text-ink-950">{m.content}</p>
                ) : (
                  <div className="border-l-2 border-marigold-500 pl-5">
                    <div className="space-y-1 leading-relaxed text-ink-700 dark:text-ink-200"><Rich text={m.content} /></div>
                    {m.notice && <p className="mt-3 text-sm text-ink-500 dark:text-ink-400">{m.notice}</p>}
                    {(m.source !== 'ai' || m.destination) && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {m.source !== 'ai' && <span className="font-mono text-[11px] text-ink-400">from the destination guide</span>}
                      {m.destination && (
                        <Link to={`/plan?destination=${m.destination}`} className="nudge text-sm text-marigold-600 dark:text-marigold-300">
                          <span className="link-draw">Plan this trip</span> <span className="arrow">→</span>
                        </Link>
                      )}
                    </div>
                    )}
                    {i === messages.length - 1 && m.suggestions?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {m.suggestions.map((s) => (
                          <button key={s} type="button" onClick={() => send(s)} className="chip">{s}</button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </li>
            ))}
            {busy && last?.role === 'user' && (
              <li className="flex items-center gap-2 border-l-2 border-marigold-500 pl-5 text-ink-500"><Spinner className="size-4" /> Thinking…</li>
            )}
          </ol>
        )}
        <div ref={endRef} />

        {error && <Alert type="error" className="mt-6">{error}</Alert>}

        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="sticky bottom-4 mt-10 flex items-end gap-2 border border-ink-900 bg-[#fffdf8] p-2 shadow-lift dark:border-ink-300 dark:bg-ink-900">
          <label htmlFor="ask" className="sr-only">Your question</label>
          <textarea
            id="ask"
            rows={1}
            value={input}
            maxLength={2000}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
            placeholder="Ask about a place, a month, food, costs…"
            className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-2 py-2.5 text-ink-900 placeholder:text-ink-400 focus:outline-none dark:text-white"
          />
          {messages.length > 0 && (
            <button type="button" onClick={() => { setMessages([]); setError(''); }} className="grid size-11 place-items-center text-ink-500 hover:text-ink-900 dark:hover:text-white" aria-label="Start over" title="Start over">
              <RotateCcw className="size-4" />
            </button>
          )}
          <button type="submit" disabled={busy || !input.trim()} className="btn-primary size-11 p-0" aria-label="Send">
            <ArrowUp className="size-5" />
          </button>
        </form>
      </div>
    </>
  );
}

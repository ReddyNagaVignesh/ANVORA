import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/ui.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

// Start times (seconds) of each part of /walkthrough.mp4.
const CHAPTERS = [
  [4, 'Sign in and home page', null],
  [15, 'Scattered information', '129 destinations in one guide, with food, stays and a live map'],
  [31, 'Unclear travel costs', 'Booking Counter: fares and Saver, Best value, Comfort plans'],
  [47, 'Language barriers', 'Phrases in 22 languages and a live translator'],
  [63, 'Not knowing when to go', 'Live weather and the best months to visit'],
  [74, 'Planning help on demand', 'The free AI travel assistant'],
  [85, 'Forgotten trips and plans', 'Dashboard with trip countdown and spending'],
];

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function WalkthroughPage() {
  useDocumentTitle('Walkthrough video');
  const video = useRef(null);

  const jump = (s) => {
    const v = video.current;
    if (!v) return;
    v.currentTime = s;
    v.play().catch(() => {});
    v.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <>
      <PageHeader
        eyebrow="Walkthrough"
        title="ANVORA in under two minutes"
        subtitle="A short tour of the live site and the six everyday travel problems it solves for people exploring India."
      />

      <div className="container-page py-10">
        <video
          ref={video}
          className="w-full rounded-sm border border-ink-900 bg-ink-900 shadow-lg dark:border-ink-700"
          src="/walkthrough.mp4"
          poster="/walkthrough-poster.jpg"
          controls
          playsInline
          preload="metadata"
        >
          <a href="/walkthrough.mp4">Download the walkthrough video</a>
        </video>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <section>
            <h2 className="border-b border-ink-900 pb-1 text-2xl text-ink-900 dark:border-ink-300 dark:text-white">In this video</h2>
            <ol>
              {CHAPTERS.map(([s, title, text], i) => (
                <li key={s} className="border-b border-sand-300 dark:border-ink-800">
                  <button type="button" onClick={() => jump(s)} className="flex w-full items-baseline gap-4 py-3 text-left hover:text-marigold-500">
                    <span className="w-12 shrink-0 font-mono text-sm text-ink-500 dark:text-ink-300">{clock(s)}</span>
                    <span>
                      <span className="font-medium text-ink-900 dark:text-white">{i > 0 ? `Problem ${i}: ` : ''}{title}</span>
                      {text && <span className="block text-sm text-ink-500 dark:text-ink-300">{text}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </section>

          <aside className="space-y-4 text-ink-700 dark:text-ink-200">
            <h2 className="border-b border-ink-900 pb-1 text-2xl text-ink-900 dark:border-ink-300 dark:text-white">Try it yourself</h2>
            <p>Everything in the video is live on this site. Start anywhere:</p>
            <ul className="space-y-2">
              <li><Link className="underline" to="/explore">Browse all 129 destinations</Link></li>
              <li><Link className="underline" to="/booking?from=guntur&to=hyderabad">Booking Counter: Guntur to Hyderabad</Link></li>
              <li><Link className="underline" to="/phrases">Language assistant</Link></li>
              <li><Link className="underline" to="/weather?destination=jaipur">Weather and best time in Jaipur</Link></li>
              <li><Link className="underline" to="/assistant">AI travel assistant</Link></li>
            </ul>
            <p className="text-sm text-ink-500 dark:text-ink-300">The dashboard scenes use a test account, so the name and trips shown are sample data.</p>
          </aside>
        </div>
      </div>
    </>
  );
}

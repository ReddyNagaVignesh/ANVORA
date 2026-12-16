import { Link } from 'react-router-dom';
import { PageHeader } from '../components/ui.jsx';
import { SplitWords } from '../components/motion.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

const SOURCES = [
  ['Destination guide', '118 destinations across India: sights, local food, best months and typical daily costs. Where an entry fee isn’t confirmed, the site says to check at the gate.'],
  ['OpenStreetMap', 'Hotels, restaurants, hidden gems, hospitals and police stations, as mapped by OpenStreetMap’s volunteer contributors. Shared under the Open Database Licence.'],
  ['Open-Meteo', 'Live weather, the 7-day forecast and last year’s month-by-month record. Licensed CC BY 4.0.'],
  ['Government helplines', 'Emergency and help numbers published by the Government of India and state services.'],
  ['AI models (optional)', 'When an AI provider is switched on, trip plans and assistant answers can come from it. Every plan says which source it came from.'],
];

export default function AboutPage() {
  useDocumentTitle('About');
  return (
    <>
      <PageHeader eyebrow="About" title="A trip planner for India, built to be honest" subtitle="Plans, costs and local know-how for the places people actually go, with every number traceable to where it came from." />

      <div className="container-page grid gap-14 py-12 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-5 text-lg leading-relaxed text-ink-700 dark:text-ink-200">
          <p className="drop-cap" data-reveal>
            Planning a trip in India usually means a dozen tabs: one for the weather, one for what things cost, one for
            where to stay, and a forum thread for what to eat. This site puts those in one place for each destination
            it covers, and is careful about where each answer comes from.
          </p>
          <p data-reveal>
            Prices here are estimates, not quotes. Places to stay and eat come from OpenStreetMap, so they’re real but
            may be incomplete or out of date in quieter towns. When something can’t be known for sure, like what a hotel
            charges tonight, we link to where you can check instead of guessing.
          </p>
          <SplitWords as="p" text="No invented reviews. No *made-up* prices." className="font-display text-3xl leading-snug text-ink-900 dark:text-white" />
        </div>

        <aside data-reveal data-delay="150">
          <h2 className="border-b border-ink-900 pb-1 text-2xl text-ink-900 dark:border-ink-300 dark:text-white">Where the information comes from</h2>
          <dl>
            {SOURCES.map(([name, text]) => (
              <div key={name} className="border-b border-sand-300 py-3 dark:border-ink-800">
                <dt className="font-medium text-ink-900 dark:text-white">{name}</dt>
                <dd className="text-sm text-ink-600 dark:text-ink-300">{text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-sm text-ink-500">Spotted something wrong? <Link to="/contact" className="link-draw text-marigold-600 dark:text-marigold-300">Tell us</Link> and we’ll fix it.</p>
        </aside>
      </div>
    </>
  );
}

import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { MODULES } from '../config/modules.js';

/** Placeholder for a section that is not built yet, so every navigation link works. */
export default function ComingSoon({ module, title, blurb }) {
  const name = module?.name || title;
  useDocumentTitle(name);
  const live = MODULES.filter((m) => m.live);

  return (
    <div className="container-page py-16 sm:py-24">
      <div className="max-w-2xl">
        <p className="eyebrow">Not ready yet</p>
        <h1 className="mt-1 text-5xl text-ink-900 dark:text-white">{name}</h1>
        <p className="mt-4 text-lg text-ink-600 dark:text-ink-300">{module?.blurb || blurb}</p>
        <p className="mt-6 border-l-2 border-marigold-500 pl-4 text-ink-600 dark:text-ink-300">
          We’re still working on this page. In the meantime, these parts of the site are ready to use:
        </p>
        <ul className="mt-4 space-y-2">
          {live.map((m) => (
            <li key={m.slug}>
              <Link to={m.path} className="text-ink-900 underline decoration-marigold-400 hover:decoration-ink-900 dark:text-white">{m.name}</Link>
            </li>
          ))}
          <li>
            <Link to="/explore" className="text-ink-900 underline decoration-marigold-400 hover:decoration-ink-900 dark:text-white">All destinations</Link>
          </li>
        </ul>
      </div>
    </div>
  );
}

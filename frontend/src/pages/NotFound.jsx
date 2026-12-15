import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <div className="container-page grid min-h-[70vh] place-items-center text-center">
      <div>
        <Compass className="mx-auto size-14 text-marigold-400" aria-hidden="true" />
        <p className="mt-4 font-display text-7xl font-semibold text-lagoon-700 dark:text-lagoon-300">404</p>
        <h1 className="mt-2 text-2xl font-semibold text-ink-900 dark:text-white">Looks like you took a wrong turn</h1>
        <p className="mt-2 text-ink-500">This page doesn't exist. Let's get you back on the map.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/" className="btn-primary">Go home</Link>
          <Link to="/explore" className="btn-outline">Explore India</Link>
        </div>
      </div>
    </div>
  );
}

import { Link } from 'react-router-dom';
import TourismMark from './TourismMark.jsx';

/** The site logo: the handwritten Tourism wordmark with its plane. */
export default function Logo({ light = false }) {
  const text = light ? 'text-sand-50' : 'text-ink-900 dark:text-white';
  return (
    <Link to="/" className={`flex items-center ${text}`} aria-label="ANVORA home">
      <TourismMark className="h-12 w-auto" />
    </Link>
  );
}

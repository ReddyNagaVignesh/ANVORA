import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';
import { MODULES } from '../config/modules.js';

export default function Footer() {
  const half = Math.ceil(MODULES.length / 2);
  return (
    <footer className="mt-24 border-t-4 border-double border-ink-900 bg-sand-100 text-ink-600 dark:border-ink-600 dark:bg-ink-900 dark:text-ink-300">
      <div className="container-page overflow-hidden pt-10">
        <p className="text-outline text-outline-hover font-display text-[17vw] leading-[0.85] tracking-tight text-ink-900 select-none lg:text-[11rem] dark:text-ink-300" data-reveal>
          Safe <span className="italic">travels.</span>
        </p>
      </div>
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs font-display text-lg leading-snug text-ink-700 italic dark:text-ink-200">
            Plans, costs and local notes for travelling around India.
          </p>
        </div>
        <FooterCol title="Plan" links={MODULES.slice(0, half).map((m) => [m.path, m.name])} />
        <FooterCol title="Discover" links={[['/explore', 'All destinations'], ...MODULES.slice(half).map((m) => [m.path, m.name])]} />
        <FooterCol
          title="About"
          links={[['/about', 'About us'], ['/contact', 'Contact'], ['/privacy', 'Privacy policy'], ['/login', 'Log in / Sign up'], ['/dashboard', 'My trips']]}
        />
      </div>
      <div className="border-t border-sand-300 dark:border-ink-700">
        <div className="container-page flex flex-col gap-1 py-4 text-xs text-ink-500 sm:flex-row sm:justify-between dark:text-ink-400">
          <p>© {new Date().getFullYear()} ANVORA</p>
          <p>Prices are estimates. Check timings and fares before you go.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }) {
  return (
    <div>
      <h3 className="text-lg text-ink-900 dark:text-white">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm">
        {links.map(([to, label]) => (
          <li key={to}>
            <Link to={to} className="hover:text-ink-900 hover:underline dark:hover:text-white">{label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

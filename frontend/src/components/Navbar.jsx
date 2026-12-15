import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Sun, Moon, ChevronDown, LayoutDashboard, LogOut, Compass, Info, Mail } from 'lucide-react';
import Logo from './Logo.jsx';
import { MODULES } from '../config/modules.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const PRIMARY = ['trip-generator', 'budget', 'assistant', 'map'];
const primary = MODULES.filter((m) => PRIMARY.includes(m.slug));
const more = MODULES.filter((m) => !PRIMARY.includes(m.slug));

const linkClass = ({ isActive }) =>
  `link-draw mx-2.5 py-1 text-sm transition-colors ${
    isActive
      ? 'is-active text-ink-900 dark:text-white'
      : 'text-ink-600 hover:text-ink-900 dark:text-ink-300 dark:hover:text-white'
  }`;

function useClickOutside(ref, onOutside) {
  useEffect(() => {
    const handler = (e) => ref.current && !ref.current.contains(e.target) && onOutside();
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [ref, onOutside]);
}

export default function Navbar() {
  const { theme, toggle } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const moreRef = useRef(null);
  const userRef = useRef(null);
  useClickOutside(moreRef, () => setMoreOpen(false));
  useClickOutside(userRef, () => setUserOpen(false));

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
    setUserOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-[1000] border-b border-ink-900/80 bg-sand-50 dark:border-ink-700 dark:bg-ink-950">
      <nav className="container-page flex h-16 items-center justify-between gap-4" aria-label="Main">
        <Logo />

        <div className="hidden items-center gap-1 lg:flex">
          <NavLink to="/explore" className={linkClass}>Explore</NavLink>
          {primary.map((m) => (
            <NavLink key={m.slug} to={m.path} className={linkClass}>{m.short}</NavLink>
          ))}
          <div className="relative" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((o) => !o)}
              aria-expanded={moreOpen}
              className="flex items-center gap-1 px-2.5 py-2 text-sm text-ink-600 hover:text-ink-900 dark:text-ink-300 dark:hover:text-white"
            >
              More <ChevronDown className={`size-4 transition ${moreOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {moreOpen && (
              <div className="card absolute top-full right-0 mt-2 grid w-[30rem] grid-cols-2 gap-0.5 p-2 shadow-lift">
                {more.map((m) => (
                  <Link key={m.slug} to={m.path} className="flex items-start gap-3 rounded-xl p-3 hover:bg-sand-100 dark:hover:bg-ink-800">
                    <m.icon className="mt-0.5 size-5 shrink-0 text-ink-500 dark:text-ink-300" aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-medium text-ink-900 dark:text-white">{m.name}</span>
                      <span className="line-clamp-1 text-xs text-ink-400">{m.blurb}</span>
                    </span>
                  </Link>
                ))}
                <div className="col-span-2 mt-1 flex gap-1 border-t border-sand-200 pt-2 dark:border-ink-700">
                  <Link to="/about" className="btn-ghost flex-1 py-2">About us</Link>
                  <Link to="/contact" className="btn-ghost flex-1 py-2">Contact</Link>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggle}
            className="grid size-10 place-items-center rounded-xl text-ink-600 transition hover:bg-sand-100 dark:text-ink-200 dark:hover:bg-ink-800"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </button>

          {user ? (
            <div className="relative hidden sm:block" ref={userRef}>
              <button
                type="button"
                onClick={() => setUserOpen((o) => !o)}
                aria-expanded={userOpen}
                className="flex items-center gap-2 rounded-xl py-1.5 pr-2 pl-1.5 hover:bg-sand-100 dark:hover:bg-ink-800"
              >
                <span className="grid size-8 place-items-center rounded-full border border-ink-800 font-display text-base text-ink-900 dark:border-ink-300 dark:text-white">
                  {user.name[0].toUpperCase()}
                </span>
                <span className="max-w-28 truncate text-sm">{user.name.split(' ')[0]}</span>
                <ChevronDown className="size-4" aria-hidden="true" />
              </button>
              {userOpen && (
                <div className="card absolute top-full right-0 mt-2 w-52 p-1.5 shadow-lift">
                  <Link to="/dashboard" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-sand-100 dark:hover:bg-ink-800">
                    <LayoutDashboard className="size-4" /> Dashboard
                  </Link>
                  <button type="button" onClick={handleLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10">
                    <LogOut className="size-4" /> Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn-primary hidden py-2 sm:inline-flex">Log in</Link>
          )}

          <button
            type="button"
            className="grid size-10 place-items-center rounded-xl hover:bg-sand-100 lg:hidden dark:hover:bg-ink-800"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </nav>
      <div className="scroll-progress absolute inset-x-0 -bottom-px h-0.5 bg-marigold-500" aria-hidden="true" />

      {mobileOpen && (
        <div className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-sand-200 bg-sand-50 lg:hidden dark:border-ink-800 dark:bg-ink-950">
          <div className="container-page grid gap-1 py-4 sm:grid-cols-2">
            <NavLink to="/explore" className={linkClass}><Compass className="mr-2 inline size-4" />Explore India</NavLink>
            {MODULES.map((m) => (
              <NavLink key={m.slug} to={m.path} className={linkClass}>
                <m.icon className="mr-2 inline size-4" aria-hidden="true" />{m.name}
              </NavLink>
            ))}
            <NavLink to="/about" className={linkClass}><Info className="mr-2 inline size-4" />About us</NavLink>
            <NavLink to="/contact" className={linkClass}><Mail className="mr-2 inline size-4" />Contact</NavLink>
            <div className="mt-2 border-t border-sand-200 pt-3 sm:col-span-2 dark:border-ink-800">
              {user ? (
                <div className="flex gap-2">
                  <Link to="/dashboard" className="btn-outline flex-1">Dashboard</Link>
                  <button type="button" onClick={handleLogout} className="btn-ghost flex-1 text-red-600">Log out</button>
                </div>
              ) : (
                <Link to="/login" className="btn-primary w-full">Log in or sign up</Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

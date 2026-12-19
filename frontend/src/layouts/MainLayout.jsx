import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import { Spinner } from '../components/ui.jsx';
import { useScrollMotion } from '../hooks/useReveal.js';
import { useTripReminders } from '../hooks/useTripReminders.js';
import TravelBackdrop from '../components/TravelBackdrop.jsx';
import SeoTags from '../components/SeoTags.jsx';

export default function MainLayout() {
  const { pathname } = useLocation();
  useScrollMotion();
  useTripReminders();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <SeoTags />
      <TravelBackdrop />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[2000] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="flex-1">
        <Suspense
          fallback={
            <div className="grid min-h-[60vh] place-items-center text-lagoon-600">
              <Spinner className="size-8" />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

import { lazy } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import MainLayout from './layouts/MainLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import ComingSoon from './pages/ComingSoon.jsx';
import Home from './pages/Home.jsx';
import ErrorPage from './pages/ErrorPage.jsx';
import { MODULES } from './config/modules.js';

// Feature pages are code-split so the home page loads fast.
const Explore = lazy(() => import('./pages/Explore.jsx'));
const TripGenerator = lazy(() => import('./pages/TripGenerator.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const TripDetail = lazy(() => import('./pages/TripDetail.jsx'));
const MapPage = lazy(() => import('./pages/MapPage.jsx'));
const BudgetPage = lazy(() => import('./pages/BudgetPage.jsx'));
const AssistantPage = lazy(() => import('./pages/AssistantPage.jsx'));
const HotelsPage = lazy(() => import('./pages/HotelsPage.jsx'));
const FoodPage = lazy(() => import('./pages/FoodPage.jsx'));
const ItinerariesPage = lazy(() => import('./pages/ItinerariesPage.jsx'));
const HiddenGemsPage = lazy(() => import('./pages/HiddenGemsPage.jsx'));
const WeatherPage = lazy(() => import('./pages/WeatherPage.jsx'));
const PhrasesPage = lazy(() => import('./pages/PhrasesPage.jsx'));
const SafetyPage = lazy(() => import('./pages/SafetyPage.jsx'));
const AboutPage = lazy(() => import('./pages/AboutPage.jsx'));
const ContactPage = lazy(() => import('./pages/ContactPage.jsx'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage.jsx'));
const BookingCounterPage = lazy(() => import('./pages/BookingCounterPage.jsx'));
const WalkthroughPage = lazy(() => import('./pages/WalkthroughPage.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

const MODULE_PAGES = {
  'trip-generator': <TripGenerator />,
  budget: <BudgetPage />,
  assistant: <AssistantPage />,
  map: <MapPage />,
  hotels: <HotelsPage />,
  food: <FoodPage />,
  itineraries: <ProtectedRoute><ItinerariesPage /></ProtectedRoute>,
  'hidden-gems': <HiddenGemsPage />,
  weather: <WeatherPage />,
  phrases: <PhrasesPage />,
  safety: <SafetyPage />,
  booking: <BookingCounterPage />,
};

const router = createBrowserRouter([
  {
    element: <MainLayout />,
    errorElement: <ErrorPage />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/explore', element: <Explore /> },
      ...MODULES.map((m) => ({
        path: m.path,
        element: MODULE_PAGES[m.slug] || <ComingSoon key={m.slug} module={m} />,
      })),
      { path: '/login', element: <Login /> },
      { path: '/dashboard', element: <ProtectedRoute><Dashboard /></ProtectedRoute> },
      { path: '/trips/:id', element: <ProtectedRoute><TripDetail /></ProtectedRoute> },
      { path: '/about', element: <AboutPage /> },
      { path: '/contact', element: <ContactPage /> },
      { path: '/privacy', element: <PrivacyPage /> },
      { path: '/walkthrough', element: <WalkthroughPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}

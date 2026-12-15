import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, Trash2 } from 'lucide-react';
import TripPlanView from '../components/trip/TripPlanView.jsx';
import { Alert, Spinner } from '../components/ui.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';

export default function TripDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [error, setError] = useState('');
  useDocumentTitle(trip?.title || 'Trip');

  useEffect(() => {
    api.trips.get(id).then((d) => setTrip(d.trip)).catch((e) => setError(e.message));
  }, [id]);

  const remove = async () => {
    if (!window.confirm('Delete this trip? This cannot be undone.')) return;
    try {
      await api.trips.remove(id);
      navigate('/dashboard');
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="container-page max-w-4xl py-10">
      <Link to="/dashboard" className="no-print mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-lagoon-700 hover:underline dark:text-lagoon-300">
        <ArrowLeft className="size-4" /> Back to dashboard
      </Link>
      {error ? (
        <Alert type="error">{error}</Alert>
      ) : !trip ? (
        <div className="grid place-items-center py-24 text-lagoon-600"><Spinner className="size-8" /></div>
      ) : (
        <TripPlanView
          trip={trip}
          actions={
            <>
              <button type="button" onClick={() => window.print()} className="btn-outline"><Printer className="size-4" /> Print / PDF</button>
              <button type="button" onClick={remove} className="btn-ghost text-red-600 dark:text-red-400"><Trash2 className="size-4" /> Delete</button>
            </>
          }
        />
      )}
    </div>
  );
}

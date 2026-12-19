import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { checkDue, checkTripReminders, remindersOn } from '../services/notifications.js';

/**
 * While ANVORA is open and the person is signed in with reminders on, checks their trips now and then
 * (at most every few hours, and when they come back to the tab) and shows any reminder that is due.
 */
export function useTripReminders() {
  const { user } = useAuth();
  useEffect(() => {
    if (!user) return undefined;
    const run = async () => {
      if (document.visibilityState !== 'visible' || !remindersOn() || !checkDue()) return;
      try {
        const { trips } = await api.trips.list();
        await checkTripReminders(trips);
      } catch {
        // A failed check just waits for the next one.
      }
    };
    run();
    document.addEventListener('visibilitychange', run);
    window.addEventListener('atp:notify-prefs', run);
    const timer = setInterval(run, 30 * 60 * 1000);
    return () => {
      document.removeEventListener('visibilitychange', run);
      window.removeEventListener('atp:notify-prefs', run);
      clearInterval(timer);
    };
  }, [user]);
}

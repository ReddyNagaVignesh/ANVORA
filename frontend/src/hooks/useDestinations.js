import { useEffect, useState } from 'react';
import { api } from '../services/api.js';

/** Loads destinations from the API, optionally filtered. */
export function useDestinations(params = {}) {
  const key = JSON.stringify(params);
  const [state, setState] = useState({ destinations: [], loading: true, error: null });

  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    api.destinations
      .list(JSON.parse(key), ctrl.signal)
      .then((d) => setState({ destinations: d.destinations, loading: false, error: null }))
      .catch((err) => {
        if (err.name !== 'AbortError') setState({ destinations: [], loading: false, error: err.message });
      });
    return () => ctrl.abort();
  }, [key]);

  return state;
}

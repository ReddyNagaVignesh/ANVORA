// Thin fetch wrapper for the backend REST API. The browser never sees any AI or database keys.

const BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'atp-token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
  /** Maps server validation details to { field: message } for forms. */
  fieldErrors() {
    return Object.fromEntries((this.details || []).map((d) => [d.field, d.message]));
  }
}

async function request(path, { method = 'GET', body, signal, anonymous = false } = {}) {
  // Public data is fetched without the sign-in token, so the CDN can serve one shared copy.
  const token = anonymous ? null : tokenStore.get();
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      signal,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Cannot reach the server. Is the backend running?', 0);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event('atp:unauthorized'));
    throw new ApiError(data.message || `Request failed (${res.status}).`, res.status, data.details);
  }
  return data;
}

export const api = {
  health: () => request('/health'),

  auth: {
    register: (body) => request('/auth/register', { method: 'POST', body }),
    login: (body) => request('/auth/login', { method: 'POST', body }),
    providers: () => request('/auth/providers'),
    google: (body) => request('/auth/google', { method: 'POST', body }),
    apple: (body) => request('/auth/apple', { method: 'POST', body }),
    me: () => request('/auth/me'),
    update: (body) => request('/auth/me', { method: 'PATCH', body }),
    changePassword: (body) => request('/auth/me/password', { method: 'POST', body }),
  },

  destinations: {
    list: (params = {}, signal) => {
      const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
      return request(`/destinations${qs ? `?${qs}` : ''}`, { signal, anonymous: true });
    },
    get: (slug) => request(`/destinations/${encodeURIComponent(slug)}`, { anonymous: true }),
  },

  map: {
    config: () => request('/map/config', { anonymous: true }),
    places: (params = {}, signal) => {
      const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
      return request(`/map/places${qs ? `?${qs}` : ''}`, { signal, anonymous: true });
    },
  },

  guide: {
    places: (slug, kind, signal) => request(`/guide/${encodeURIComponent(slug)}/places/${kind}`, { signal }),
    weather: (slug, signal) => request(`/guide/${encodeURIComponent(slug)}/weather`, { signal }),
  },
  safety: (slug) => request(`/safety${slug ? `?destination=${encodeURIComponent(slug)}` : ''}`),
  phrases: (slug) => request(`/phrases${slug ? `?destination=${encodeURIComponent(slug)}` : ''}`),
  translate: (body) => request('/phrases/translate', { method: 'POST', body, anonymous: true }),
  transcribe: (body) => request('/phrases/transcribe', { method: 'POST', body, anonymous: true }),
  /** WAV audio of `text` read aloud in language `lang`, as a Blob. */
  speak: async (lang, text) => {
    let res;
    try {
      res = await fetch(`${BASE}/phrases/speak?${new URLSearchParams({ lang, text })}`);
    } catch {
      throw new ApiError('Cannot reach the server to play the sound.', 0);
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new ApiError(data.message || `Sound failed (${res.status}).`, res.status);
    }
    return res.blob();
  },
  budget: (body) => request('/budget/estimate', { method: 'POST', body }),
  assistant: (messages) => request('/assistant/chat', { method: 'POST', body: { messages } }),
  assistantStatus: () => request('/assistant/status'),
  contact: (body) => request('/contact', { method: 'POST', body }),

  journey: {
    places: () => request('/journey/places', { anonymous: true }),
    estimate: (body) => request('/journey/estimate', { method: 'POST', body, anonymous: true }),
  },

  trips: {
    generate: (body) => request('/trips/generate', { method: 'POST', body }),
    save: (body) => request('/trips', { method: 'POST', body }),
    list: () => request('/trips'),
    get: (id) => request(`/trips/${id}`),
    update: (id, body) => request(`/trips/${id}`, { method: 'PATCH', body }),
    remove: (id) => request(`/trips/${id}`, { method: 'DELETE' }),
  },
};

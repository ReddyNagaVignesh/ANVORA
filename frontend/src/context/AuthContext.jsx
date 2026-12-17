import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStore } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    if (!tokenStore.get()) return;
    api.auth
      .me()
      .then((d) => setUser(d.user))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    window.addEventListener('atp:unauthorized', logout);
    return () => window.removeEventListener('atp:unauthorized', logout);
  }, [logout]);

  const value = useMemo(() => {
    const handleAuth = (d) => {
      tokenStore.set(d.token);
      setUser(d.user);
      return d.user;
    };
    return {
      user,
      loading,
      login: (creds) => api.auth.login(creds).then(handleAuth),
      register: (data) => api.auth.register(data).then(handleAuth),
      loginWithGoogle: (accessToken) => api.auth.google({ accessToken }).then(handleAuth),
      loginWithApple: (body) => api.auth.apple(body).then(handleAuth),
      logout,
      setUser,
    };
  }, [user, loading, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

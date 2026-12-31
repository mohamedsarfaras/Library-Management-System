import { createContext, useContext, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../utils/constants';
import { authApi } from '../api/authApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On mount: if we have a token, verify it with the backend.
  // If invalid/expired, clear the session. If valid, restore the user.
  useEffect(() => {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    const stored = localStorage.getItem(STORAGE_KEYS.USER);

    if (!token || !stored) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        await authApi.me(); // 401s if token is dead
        if (cancelled) return;
        setUser(JSON.parse(stored));
      } catch {
        if (cancelled) return;
        localStorage.removeItem(STORAGE_KEYS.TOKEN);
        localStorage.removeItem(STORAGE_KEYS.USER);
        setUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const persist = ({ token, user: sessionUser }) => {
    localStorage.setItem(STORAGE_KEYS.TOKEN, token);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(sessionUser));
    setUser(sessionUser);
  };

  const login = async (email, password) => {
    const normalized = String(email).trim().toLowerCase();
    const result = await authApi.login({ email: normalized, password });
    persist(result);
    return { user: result.user };
  };

  const register = async ({ name, email, phone, password }) => {
    const normalized = String(email).trim().toLowerCase();
    const result = await authApi.register({
      name: name.trim(),
      email: normalized,
      phone,
      password,
    });
    persist(result);
    return { user: result.user };
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    setUser(null);
  };

  // Merge partial updates into the current user and persist.
  // Used after profile save so the header/sidebar reflects the new name.
  const updateUser = (patch) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(next));
      return next;
    });
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    updateUser,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'ADMIN',
    isUser: user?.role === 'USER',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
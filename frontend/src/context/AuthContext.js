import { createContext, useContext, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../utils/constants';

const AuthContext = createContext(null);

// Mock users — swap with real API later.
const MOCK_USERS = [
  {
    id: 1,
    email: 'sarf@test.com',
    password: 'test123',
    role: 'ADMIN',
    name: 'Sarf',
    token: 'mock-admin-token',
  },
  {
    id: 2,
    email: 'user@test.com',
    password: 'user123',
    role: 'USER',
    name: 'Test User',
    token: 'mock-user-token',
  },
];

const delay = (ms) => new Promise((res) => setTimeout(res, ms));

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.USER);
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem(STORAGE_KEYS.USER);
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    await delay(400);
    const normalized = String(email).trim().toLowerCase();
    const found = MOCK_USERS.find(
      (u) => u.email === normalized && u.password === password
    );
    if (!found) throw new Error('Invalid email or password');

    const sessionUser = {
      id: found.id,
      email: found.email,
      name: found.name,
      role: found.role,
      token: found.token,
    };
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(sessionUser));
    localStorage.setItem(STORAGE_KEYS.TOKEN, found.token);
    setUser(sessionUser);
    return { user: sessionUser };
  };

  const register = async ({ name, email, password }) => {
    await delay(500);
    const normalized = String(email).trim().toLowerCase();
    if (MOCK_USERS.some((u) => u.email === normalized)) {
      throw new Error('An account with this email already exists');
    }

    // Mock-only: assign a fake new id
    const sessionUser = {
      id: 999, // not in MOCK_USERS — fine for mock register flow
      email: normalized,
      name: name.trim(),
      role: 'USER',
      token: 'mock-new-user-token',
    };
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(sessionUser));
    localStorage.setItem(STORAGE_KEYS.TOKEN, sessionUser.token);
    setUser(sessionUser);
    return { user: sessionUser };
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    setUser(null);
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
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
import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';

const SettingsContext = createContext(null);

const STORAGE_KEY = 'lms_settings';

const DEFAULTS = {
  theme: 'light',           // light | dark | system
  currency: 'INR',          // INR | USD | EUR
  dateFormat: 'DD MMM YYYY',
  notifications: {
    dueSoon: true,
    overdue: true,
    fineIssued: true,
    wishlistAvailable: false,
  },
};

function applyTheme(theme) {
  const root = document.documentElement;
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  const effective = theme === 'system' ? (prefersDark ? 'dark' : 'light') : theme;
  if (effective === 'dark') root.classList.add('theme-dark');
  else root.classList.remove('theme-dark');
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULTS);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setSettings({
          ...DEFAULTS,
          ...parsed,
          notifications: { ...DEFAULTS.notifications, ...(parsed.notifications || {}) },
        });
      } else {
        applyTheme(DEFAULTS.theme);
      }
    } catch {
      applyTheme(DEFAULTS.theme);
    }
  }, []);

  // Apply theme whenever it changes
  useEffect(() => {
    applyTheme(settings.theme);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  // React to system theme changes (when theme === 'system')
  useEffect(() => {
    if (settings.theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => applyTheme('system');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [settings.theme]);

  const update = useCallback((patch) => {
    setSettings((prev) => ({
      ...prev,
      ...patch,
      notifications:
        patch.notifications !== undefined
          ? { ...prev.notifications, ...patch.notifications }
          : prev.notifications,
    }));
  }, []);

  const setNotification = useCallback((key, value) => {
    setSettings((prev) => ({
      ...prev,
      notifications: { ...prev.notifications, [key]: value },
    }));
  }, []);

  const reset = useCallback(() => {
    setSettings(DEFAULTS);
  }, []);

  const value = useMemo(
    () => ({ settings, update, setNotification, reset }),
    [settings, update, setNotification, reset]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
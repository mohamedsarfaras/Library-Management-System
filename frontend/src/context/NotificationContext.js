import { createContext, useContext, useState, useCallback, useEffect } from 'react';

const NotificationContext = createContext(null);

let idCounter = 1;

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);
  const [toasts, setToasts] = useState([]);

  // Clear notifications if the user logs out (token is removed)
  useEffect(() => {
    const handleStorageChange = () => {
      if (!localStorage.getItem('lms_token')) {
        setNotifications([]);
        setToasts([]);
      }
    };
    window.addEventListener('storage', handleStorageChange);
    
    // Also check on mount (in case of hard refresh after logout)
    handleStorageChange();

    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const notify = useCallback((message, type = 'info') => {
    const id = idCounter++;
    setNotifications((prev) => [
      { id, message, type, read: false, createdAt: new Date().toISOString() },
      ...prev,
    ]);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearAll = useCallback(() => setNotifications([]), []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{ notifications, toasts, notify, markAllRead, clearAll, unreadCount }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider');
  return ctx;
}
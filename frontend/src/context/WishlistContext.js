import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { wishlistApi } from '../api';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user?.id) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const list = await wishlistApi.my(user.id);
      setItems(list);
    } catch {
      // silent — auth check will handle
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // Load on login / user change / logout
  useEffect(() => {
    if (!isAuthenticated) {
      setItems([]);
      return;
    }
    refresh();
  }, [isAuthenticated, refresh]);

  // Derived set for O(1) lookups
  const wishlistIds = useMemo(() => new Set(items.map((i) => i.bookId)), [items]);

  const has = useCallback((bookId) => wishlistIds.has(Number(bookId)), [wishlistIds]);

  const add = useCallback(
    async (bookId) => {
      if (!user?.id) throw new Error('Not authenticated');
      const created = await wishlistApi.add(user.id, bookId);
      setItems((prev) => {
        if (prev.some((i) => i.bookId === created.bookId)) return prev;
        return [created, ...prev];
      });
      return created;
    },
    [user?.id]
  );

  const remove = useCallback(
    async (bookId) => {
      if (!user?.id) throw new Error('Not authenticated');
      await wishlistApi.remove(user.id, bookId);
      setItems((prev) => prev.filter((i) => i.bookId !== Number(bookId)));
    },
    [user?.id]
  );

  const toggle = useCallback(
    async (bookId) => {
      if (has(bookId)) {
        await remove(bookId);
        return { action: 'removed' };
      } else {
        await add(bookId);
        return { action: 'added' };
      }
    },
    [has, add, remove]
  );

  const value = useMemo(
    () => ({
      items,
      wishlistIds,
      count: items.length,
      loading,
      has,
      add,
      remove,
      toggle,
      refresh,
    }),
    [items, wishlistIds, loading, has, add, remove, toggle, refresh]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
}
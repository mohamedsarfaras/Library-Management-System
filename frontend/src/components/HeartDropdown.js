import { useState, useRef, useEffect } from 'react';
import { FiHeart, FiBookOpen, FiX } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { useNotifications } from '../context/NotificationContext';

export default function HeartDropdown() {
  const { user } = useAuth();
  const { items, count, remove } = useWishlist();
  const { notify } = useNotifications();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function onClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleRemove = async (bookId) => {
    try {
      await remove(bookId);
      notify('Removed from wishlist', 'info');
    } catch (e) {
      notify(e.message || 'Failed', 'error');
    }
  };

  const goToWishlistPage = () => {
    setOpen(false);
    const path = user?.role === 'ADMIN' ? '/admin/books' : '/user/my-books';
    // Pass state so the page knows to open the Wishlist tab
    navigate(path, { state: { openWishlistTab: true } });
  };

  return (
    <div className="dropdown-wrap" ref={ref}>
      <button
        className="icon-btn"
        onClick={() => setOpen((v) => !v)}
        aria-label="Wishlist"
      >
        <FiHeart size={18} />
        {count > 0 && <span className="icon-badge">{count}</span>}
      </button>

      {open && (
        <div className="dropdown-panel">
          <div className="dropdown-head">
            <strong>Wishlist</strong>
            <button className="btn-ghost" onClick={goToWishlistPage}>
              View all
            </button>
          </div>
          <div className="dropdown-body">
            {items.length === 0 ? (
              <div className="dropdown-empty">Your wishlist is empty</div>
            ) : (
              items.slice(0, 6).map((w) => (
                <div key={w.id} className="wishlist-dd-item">
                  <div className="wishlist-dd-cover">
                    {w.bookCoverUrl ? (
                      <img src={w.bookCoverUrl} alt={w.bookTitle} />
                    ) : (
                      <div className="wishlist-dd-cover-fallback">
                        <FiBookOpen size={14} />
                      </div>
                    )}
                  </div>
                  <div className="wishlist-dd-main">
                    <div className="wishlist-dd-title">{w.bookTitle}</div>
                    <div className="wishlist-dd-sub">{w.bookAuthor}</div>
                  </div>
                  <span
                    className={`badge-status ${
                      w.availableQty > 0 ? 'badge-success' : 'badge-danger'
                    }`}
                    style={{ fontSize: '9px', padding: '1px 6px' }}
                  >
                    {w.availableQty > 0 ? 'Available' : 'Out'}
                  </span>
                  <button
                    className="btn-ghost text-danger wishlist-dd-remove"
                    onClick={() => handleRemove(w.bookId)}
                    title="Remove"
                  >
                    <FiX size={13} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
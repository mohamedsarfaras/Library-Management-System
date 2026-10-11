import { FiHeart, FiBookOpen, FiX, FiCheck } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { useNotifications } from '../context/NotificationContext';
import { borrowApi } from '../api';
import EmptyState from './EmptyState';

export default function WishlistTable({
  borrowedBookIds = new Set(),
  onBorrowed,
  onViewDetails,
}) {
  const { user } = useAuth();
  const { items, remove } = useWishlist();
  const { notify } = useNotifications();

  const handleRemove = async (bookId) => {
    try {
      await remove(bookId);
      notify('Removed from wishlist', 'info');
    } catch (e) {
      notify(e.message || 'Failed to remove', 'error');
    }
  };

  const handleBorrow = async (bookId, title) => {
    try {
      await borrowApi.create(user.id, bookId);
      notify(`You borrowed "${title}"`, 'success');
      onBorrowed?.(bookId);
    } catch (e) {
      notify(e.message || 'Failed to borrow', 'error');
    }
  };

  if (!items.length) {
    return (
      <EmptyState
        icon={FiHeart}
        title="Wishlist is empty"
        message="Tap the heart on any book to save it here."
      />
    );
  }

  return (
    <div className="table-responsive">
      <table className="table-base">
        <thead>
          <tr>
            <th style={{ width: 60 }}></th>
            <th>Book</th>
            <th>Category</th>
            <th style={{ width: 140 }}>Availability</th>
            <th style={{ width: 160 }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {items.map((w) => {
            const isBorrowed = borrowedBookIds.has(w.bookId);
            const outOfStock = !w.availableQty || w.availableQty === 0;
            return (
              <tr key={w.id}>
                <td>
                  <div className="wishlist-thumb">
                    {w.bookCoverUrl ? (
                      <img
                        src={w.bookCoverUrl}
                        alt={w.bookTitle}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          e.currentTarget.nextSibling?.classList.remove('d-none');
                        }}
                      />
                    ) : null}
                    <div
                      className={`wishlist-thumb-fallback ${
                        w.bookCoverUrl ? 'd-none' : ''
                      }`}
                    >
                      <FiBookOpen size={16} />
                    </div>
                  </div>
                </td>
                <td>
                  <div
                    className="cell-name"
                    style={{ cursor: onViewDetails ? 'pointer' : 'default' }}
                    onClick={() => onViewDetails?.(w.bookId)}
                  >
                    {w.bookTitle}
                  </div>
                  <div className="cell-sub">{w.bookAuthor}</div>
                </td>
                <td>
                  <span className="badge-status badge-muted">{w.bookCategory}</span>
                </td>
                <td>
                  <span
                    className={`badge-status ${
                      outOfStock ? 'badge-danger' : 'badge-success'
                    }`}
                  >
                    {outOfStock ? 'Out of stock' : 'Available'}
                  </span>
                </td>
                <td>
                  <div className="d-flex gap-2 align-items-center">
                    {isBorrowed ? (
                      <span className="badge-status badge-info d-inline-flex align-items-center gap-1">
                        <FiCheck size={11} /> Borrowed
                      </span>
                    ) : (
                      <button
                        className="btn-accent"
                        style={{ padding: '5px 12px', fontSize: 'var(--fs-xs)' }}
                        disabled={outOfStock}
                        onClick={() => handleBorrow(w.bookId, w.bookTitle)}
                      >
                        <FiBookOpen size={12} /> Borrow
                      </button>
                    )}
                    <button
                      className="btn-ghost text-danger"
                      onClick={() => handleRemove(w.bookId)}
                      title="Remove from wishlist"
                    >
                      <FiX size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
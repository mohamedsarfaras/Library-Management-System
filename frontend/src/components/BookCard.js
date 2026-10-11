import { FiBookOpen, FiHeart } from 'react-icons/fi';

const availabilityBadge = (book) => {
  if (!book.active) return { cls: 'badge-muted', text: 'Inactive' };
  if (book.availableQty === 0) return { cls: 'badge-danger', text: 'Out of stock' };
  if (book.availableQty <= 2) return { cls: 'badge-warning', text: `${book.availableQty} left` };
  return { cls: 'badge-success', text: 'Available' };
};

export default function BookCard({
  book,
  onViewDetails,
  actions = null,
  wishlistState = null, // { inWishlist: bool, onClick: fn, disabled: bool }
  compact = false,
}) {
  const badge = availabilityBadge(book);

  return (
    <div className={`book-card ${compact ? 'book-card-compact' : ''}`}>
      <div className="book-cover-wrap">
        {book.coverUrl ? (
          <img
            src={book.coverUrl}
            alt={book.title}
            className="book-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              e.currentTarget.nextSibling?.classList.remove('d-none');
            }}
          />
        ) : null}
        <div className={`book-cover-fallback ${book.coverUrl ? 'd-none' : ''}`}>
          <FiBookOpen size={28} />
        </div>

        {/* Top-left heart (wishlist) */}
        {wishlistState && (
          <button
            type="button"
            className={`book-heart ${
              wishlistState.inWishlist ? 'book-heart-active' : ''
            }`}
            onClick={(e) => {
              e.stopPropagation();
              wishlistState.onClick?.(book);
            }}
            disabled={wishlistState.disabled}
            aria-label={wishlistState.inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
            title={wishlistState.inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            <FiHeart
              size={14}
              fill={wishlistState.inWishlist ? 'currentColor' : 'none'}
            />
          </button>
        )}

        {/* Top-right availability badge */}
        <span className={`badge-status ${badge.cls} book-badge`}>{badge.text}</span>
      </div>

      <div className="book-body">
        <h4 className="book-title" title={book.title}>{book.title}</h4>
        <p className="book-author">{book.author}</p>
        <div className="book-meta">
          <span className="badge-status badge-muted">{book.category}</span>
        </div>

        {actions && <div className="book-actions">{actions}</div>}

        {onViewDetails && !actions && (
          <button
            className="btn-ghost book-details-btn"
            onClick={() => onViewDetails(book)}
          >
            Details
          </button>
        )}
      </div>
    </div>
  );
}
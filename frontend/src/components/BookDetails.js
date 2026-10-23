import { useEffect, useState } from 'react';
import Modal from './Modal';
import { FiBookOpen } from 'react-icons/fi';
import { formatCurrency } from '../utils/formatters';
import { bookApi } from '../api';
import Loading from './Loading';

export default function BookDetails({ open, onClose, book, actions = null }) {
  // Self-fetch the full book by id when the modal opens.
  // Callers may pass a shallow book (borrow row, dashboard strip, wishlist
  // row) — this modal always shows the freshest, complete data.
  const [full, setFull] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !book?.id) {
      setFull(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    bookApi
      .getById(book.id)
      .then((data) => {
        if (!cancelled) setFull(data);
      })
      .catch(() => {
        if (!cancelled) setFull(book); // fall back to the shallow object
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, book?.id]);

  if (!book) return null;

  const b = full ?? book;

  const availability =
    !b.active
      ? { cls: 'badge-muted', text: 'Inactive' }
      : b.availableQty === 0
      ? { cls: 'badge-danger', text: 'Out of stock' }
      : b.availableQty <= 2
      ? { cls: 'badge-warning', text: `${b.availableQty} left` }
      : { cls: 'badge-success', text: 'Available' };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Book details"
      size="lg"
      footer={actions}
    >
      {loading && !full ? (
        <Loading label="Loading book..." />
      ) : (
        <div className="book-details">
          <div className="book-details-cover">
            {b.coverUrl ? (
              <img
                src={b.coverUrl}
                alt={b.title}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.nextSibling?.classList.remove('d-none');
                }}
              />
            ) : null}
            <div className={`book-cover-fallback ${b.coverUrl ? 'd-none' : ''}`}>
              <FiBookOpen size={40} />
            </div>
          </div>

          <div className="book-details-info">
            <div className="d-flex align-items-start justify-content-between gap-3">
              <h3 className="mb-1">{b.title}</h3>
              <span className={`badge-status ${availability.cls}`}>
                {availability.text}
              </span>
            </div>
            <p className="text-muted-sm mb-4">by {b.author}</p>

            <div className="book-details-grid">
              <div>
                <div className="detail-label">Category</div>
                <div className="detail-value">{b.category || '—'}</div>
              </div>
              <div>
                <div className="detail-label">ISBN</div>
                <div className="detail-value">{b.isbn || '—'}</div>
              </div>
              <div>
                <div className="detail-label">Publisher</div>
                <div className="detail-value">{b.publisher || '—'}</div>
              </div>
              <div>
                <div className="detail-label">Publication Year</div>
                <div className="detail-value">{b.publicationYear || '—'}</div>
              </div>
              <div>
                <div className="detail-label">Language</div>
                <div className="detail-value">{b.language || '—'}</div>
              </div>
              <div>
                <div className="detail-label">Price</div>
                <div className="detail-value">{formatCurrency(b.price)}</div>
              </div>
              <div>
                <div className="detail-label">Quantity</div>
                <div className="detail-value">{b.quantity ?? '—'}</div>
              </div>
              <div>
                <div className="detail-label">Available</div>
                <div className="detail-value">{b.availableQty ?? '—'}</div>
              </div>
            </div>

            {b.description && (
              <>
                <div className="divider" />
                <div className="detail-label">Description</div>
                <p className="detail-value mb-0">{b.description}</p>
              </>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
import Modal from './Modal';
import { FiBookOpen } from 'react-icons/fi';
import { formatCurrency } from '../utils/formatters';

export default function BookDetails({ open, onClose, book, actions = null }) {
  if (!book) return null;

  const availability =
    !book.active
      ? { cls: 'badge-muted', text: 'Inactive' }
      : book.availableQty === 0
      ? { cls: 'badge-danger', text: 'Out of stock' }
      : book.availableQty <= 2
      ? { cls: 'badge-warning', text: `${book.availableQty} left` }
      : { cls: 'badge-success', text: 'Available' };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Book details"
      size="lg"
      footer={actions}
    >
      <div className="book-details">
        <div className="book-details-cover">
          {book.coverUrl ? (
            <img
              src={book.coverUrl}
              alt={book.title}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                e.currentTarget.nextSibling?.classList.remove('d-none');
              }}
            />
          ) : null}
          <div className={`book-cover-fallback ${book.coverUrl ? 'd-none' : ''}`}>
            <FiBookOpen size={40} />
          </div>
        </div>

        <div className="book-details-info">
          <div className="d-flex align-items-start justify-content-between gap-3">
            <h3 className="mb-1">{book.title}</h3>
            <span className={`badge-status ${availability.cls}`}>{availability.text}</span>
          </div>
          <p className="text-muted-sm mb-4">by {book.author}</p>

          <div className="book-details-grid">
            <div>
              <div className="detail-label">Category</div>
              <div className="detail-value">{book.category || '—'}</div>
            </div>
            <div>
              <div className="detail-label">ISBN</div>
              <div className="detail-value">{book.isbn || '—'}</div>
            </div>
            <div>
              <div className="detail-label">Publisher</div>
              <div className="detail-value">{book.publisher || '—'}</div>
            </div>
            <div>
              <div className="detail-label">Publication Year</div>
              <div className="detail-value">{book.publicationYear || '—'}</div>
            </div>
            <div>
              <div className="detail-label">Language</div>
              <div className="detail-value">{book.language || '—'}</div>
            </div>
            <div>
              <div className="detail-label">Price</div>
              <div className="detail-value">{formatCurrency(book.price)}</div>
            </div>
            <div>
              <div className="detail-label">Quantity</div>
              <div className="detail-value">{book.quantity ?? '—'}</div>
            </div>
            <div>
              <div className="detail-label">Available</div>
              <div className="detail-value">{book.availableQty ?? '—'}</div>
            </div>
          </div>

          {book.description && (
            <>
              <div className="divider" />
              <div className="detail-label">Description</div>
              <p className="detail-value mb-0">{book.description}</p>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
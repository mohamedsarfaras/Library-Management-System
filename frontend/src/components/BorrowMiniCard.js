import { FiBookOpen, FiClock } from 'react-icons/fi';
import { formatDate, isOverdue } from '../utils/formatters';

export default function BorrowMiniCard({ borrow, onClick }) {
  if (!borrow) return null;
  const overdue = borrow.status === 'OVERDUE' || (isOverdue(borrow.dueDate) && borrow.status !== 'RETURNED');

  return (
    <button
      type="button"
      className={`borrow-mini ${overdue ? 'borrow-mini-overdue' : ''}`}
      onClick={onClick}
    >
      <div className="borrow-mini-cover">
        {borrow.book?.coverUrl ? (
          <img
            src={borrow.book.coverUrl}
            alt={borrow.book?.title}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              e.currentTarget.nextSibling?.classList.remove('d-none');
            }}
          />
        ) : null}
        <div className={`borrow-mini-cover-fallback ${borrow.book?.coverUrl ? 'd-none' : ''}`}>
          <FiBookOpen size={20} />
        </div>
      </div>

      <div className="borrow-mini-body">
        <div className="borrow-mini-title" title={borrow.book?.title}>
          {borrow.book?.title || '—'}
        </div>
        <div className="borrow-mini-author">{borrow.book?.author || '—'}</div>
        <div className={`borrow-mini-due ${overdue ? 'text-danger' : ''}`}>
          <FiClock size={11} />
          {overdue ? 'Overdue since ' : 'Due '}
          {formatDate(borrow.dueDate)}
        </div>
        <span
          className={`badge-status ${overdue ? 'badge-danger' : 'badge-info'}`}
          style={{ fontSize: '9px', padding: '1px 6px' }}
        >
          {overdue ? 'Overdue' : 'Borrowed'}
        </span>
      </div>
    </button>
  );
}
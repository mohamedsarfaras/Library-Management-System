import { Link } from 'react-router-dom';
import { formatDate } from '../utils/formatters';

export default function ActivityItem({ borrow }) {
  if (!borrow) return null;
  const { user, book, borrowDate, status, overdue } = borrow;
  const isReturned = status === 'RETURNED';

  return (
    <div className="activity-item">
      <div className="activity-avatar">
        {(user?.name || '?')
          .split(' ')
          .map((s) => s[0])
          .join('')
          .slice(0, 2)
          .toUpperCase()}
      </div>
      <div className="activity-main">
        <div className="activity-line">
          <strong>{user?.name || 'Unknown'}</strong> borrowed{' '}
          <em>{book?.title || 'a book'}</em>
        </div>
        <div className="activity-meta">
          {formatDate(borrowDate)}
          {overdue && <span className="badge-status badge-danger ms-2">Overdue</span>}
          {isReturned && <span className="badge-status badge-muted ms-2">Returned</span>}
        </div>
      </div>
      <Link to="/admin/members" className="btn-ghost activity-link">View member</Link>
    </div>
  );
}
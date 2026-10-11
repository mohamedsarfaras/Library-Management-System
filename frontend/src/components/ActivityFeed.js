import { FiBookOpen, FiDollarSign, FiHeart, FiEdit3, FiCornerUpLeft } from 'react-icons/fi';
import { formatDate } from '../utils/formatters';
import EmptyState from './EmptyState';

const TYPE_META = {
  borrow: { Icon: FiBookOpen, cls: 'activity-icon-borrow', label: 'Borrowed' },
  return: { Icon: FiCornerUpLeft, cls: 'activity-icon-return', label: 'Returned' },
  fine_paid: { Icon: FiDollarSign, cls: 'activity-icon-paid', label: 'Paid fine' },
  fine_issued: { Icon: FiDollarSign, cls: 'activity-icon-fine', label: 'Fine issued' },
  fine_waived: { Icon: FiDollarSign, cls: 'activity-icon-waived', label: 'Fine waived' },
  wishlist_add: { Icon: FiHeart, cls: 'activity-icon-wish', label: 'Wishlisted' },
  waive_request: { Icon: FiEdit3, cls: 'activity-icon-request', label: 'Requested waive' },
};

export default function ActivityFeed({ activities = [], limit = 8 }) {
  if (!activities.length) {
    return <EmptyState title="No recent activity" message="Your actions will appear here." />;
  }

  return (
    <div className="activity-feed">
      {activities.slice(0, limit).map((a, i) => {
        const meta = TYPE_META[a.type] || TYPE_META.borrow;
        const Icon = meta.Icon;
        return (
          <div key={i} className="activity-feed-item">
            <div className={`activity-feed-icon ${meta.cls}`}>
              <Icon size={14} />
            </div>
            <div className="activity-feed-main">
              <div className="activity-feed-line">
                <span className="activity-feed-label">{meta.label}</span>
                {a.title && <span className="activity-feed-title">{a.title}</span>}
              </div>
              {a.subtitle && (
                <div className="activity-feed-sub">{a.subtitle}</div>
              )}
            </div>
            <div className="activity-feed-time">{formatDate(a.date)}</div>
          </div>
        );
      })}
    </div>
  );
}
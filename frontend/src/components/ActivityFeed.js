import {
  FiBookOpen, FiDollarSign, FiHeart, FiEdit3, FiCornerUpLeft, FiX, FiCheckCircle, FiUserPlus, FiUserX, FiShieldOff
} from 'react-icons/fi';
import { formatDate } from '../utils/formatters';
import EmptyState from './EmptyState';

const TYPE_META = {
  // User Actions
  borrow: { Icon: FiBookOpen, cls: 'activity-icon-borrow', label: 'Borrowed' },
  return: { Icon: FiCornerUpLeft, cls: 'activity-icon-return', label: 'Returned' },
  wishlist_add: { Icon: FiHeart, cls: 'activity-icon-wish', label: 'Wishlisted' },
  wishlist_remove: { Icon: FiX, cls: 'activity-icon-danger', label: 'Removed from wishlist' },
  fine_paid: { Icon: FiDollarSign, cls: 'activity-icon-paid', label: 'Paid fine' },
  waive_request: { Icon: FiEdit3, cls: 'activity-icon-request', label: 'Requested waive' },
  
  // Admin Actions
  fine_issued: { Icon: FiDollarSign, cls: 'activity-icon-fine', label: 'Fine issued' },
  fine_waived: { Icon: FiCheckCircle, cls: 'activity-icon-waived', label: 'Fine waived' },
  waive_declined: { Icon: FiX, cls: 'activity-icon-danger', label: 'Waive declined' },
  member_promoted: { Icon: FiUserPlus, cls: 'activity-icon-success', label: 'Promoted' },
  member_demoted: { Icon: FiShieldOff, cls: 'activity-icon-danger', label: 'Demoted' },
  member_deactivated: { Icon: FiUserX, cls: 'activity-icon-danger', label: 'Deactivated' },
};

export default function ActivityFeed({ activities = [], limit = 8 }) {
  if (!activities.length) {
    return <EmptyState title="No recent activity" message="Actions will appear here." />;
  }

  // Ensure we sort by date descending (Latest first)
  const sorted = [...activities].sort((a, b) => {
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  return (
    <div className="activity-feed">
      {sorted.slice(0, limit).map((a, i) => {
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
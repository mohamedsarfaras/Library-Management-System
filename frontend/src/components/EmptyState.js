import { FiInbox } from 'react-icons/fi';

export default function EmptyState({
  icon: Icon = FiInbox,
  title = 'Nothing here yet',
  message = '',
  action = null,
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Icon size={26} />
      </div>
      <h4 className="empty-title">{title}</h4>
      {message && <p className="empty-msg">{message}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
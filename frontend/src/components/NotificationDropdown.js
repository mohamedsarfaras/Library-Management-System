import { useState, useRef, useEffect } from 'react';
import { FiBell } from 'react-icons/fi';
import { useNotifications } from '../context/NotificationContext';

export default function NotificationDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { notifications, unreadCount, markAllRead, clearAll } = useNotifications();

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div className="dropdown-wrap" ref={ref}>
      <button
        className="icon-btn"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifications"
      >
        <FiBell size={18} />
        {unreadCount > 0 && <span className="icon-badge">{unreadCount}</span>}
      </button>

      {open && (
        <div className="dropdown-panel">
          <div className="dropdown-head">
            <strong>Notifications</strong>
            <div className="d-flex gap-2">
              <button className="btn-ghost" onClick={markAllRead}>Mark read</button>
              <button className="btn-ghost" onClick={clearAll}>Clear</button>
            </div>
          </div>
          <div className="dropdown-body">
            {notifications.length === 0 ? (
              <div className="dropdown-empty">No notifications</div>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className={`dropdown-item ${n.read ? '' : 'dropdown-item-unread'}`}>
                  <span className={`dot dot-${n.type}`} />
                  <div>
                    <div className="dropdown-item-msg">{n.message}</div>
                    <div className="dropdown-item-time">
                      {new Date(n.createdAt).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
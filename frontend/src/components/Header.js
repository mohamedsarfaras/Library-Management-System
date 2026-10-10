import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FiMenu, FiSearch, FiLogOut, FiUser } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import NotificationDropdown from './NotificationDropdown';

const TITLES = {
  '/admin/dashboard': 'Dashboard',
  '/admin/books': 'Books',
  '/admin/members': 'Members',
  '/admin/fines-reports': 'Fines & Reports',
  '/user/dashboard': 'Dashboard',
  '/user/books': 'Books',
  '/user/my-books': 'My Books',
  '/user/fines-reports': 'Fines & Reports',
  '/settings': 'Settings',
};

export default function Header({ onMenuClick }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const title = TITLES[location.pathname] || 'Library';

  useEffect(() => {
    function handleClick(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/signin', { replace: true });
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="header">
      <div className="header-left">
        <button className="icon-btn header-menu-btn" onClick={onMenuClick} aria-label="Menu">
          <FiMenu size={20} />
        </button>
        <h2 className="header-title">{title}</h2>
      </div>

      <div className="header-search">
        <FiSearch size={16} />
        <input placeholder="Search books, members..." />
      </div>

      <div className="header-actions">
        <NotificationDropdown />

        <div className="dropdown-wrap" ref={profileRef}>
          <button
            className="profile-btn"
            onClick={() => setProfileOpen((v) => !v)}
          >
            <span className="profile-avatar">{initials}</span>
            <div className="profile-meta">
              <div className="profile-name">{user?.name}</div>
              <div className="profile-role">{user?.role}</div>
            </div>
          </button>

          {profileOpen && (
            <div className="dropdown-panel dropdown-panel-right">
              <div className="dropdown-head">
                <strong>{user?.name}</strong>
              </div>
              <div className="dropdown-body">
                <div className="dropdown-item">
                  <FiUser size={14} /> <span>{user?.email}</span>
                </div>
                <button className="dropdown-action" onClick={handleLogout}>
                  <FiLogOut size={14} /> <span>Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
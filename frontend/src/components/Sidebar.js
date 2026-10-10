import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { APP_NAME } from '../utils/constants';
import {
  FiGrid,
  FiBook,
  FiUsers,
  FiHeart,
  FiSettings,
} from 'react-icons/fi';
import { FaIndianRupeeSign } from 'react-icons/fa6';

const ADMIN_LINKS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: FiGrid },
  { to: '/admin/books', label: 'Books', icon: FiBook },
  { to: '/admin/members', label: 'Members', icon: FiUsers },
  { to: '/admin/fines-reports', label: 'Fines & Reports', icon: FaIndianRupeeSign },
];

const USER_LINKS = [
  { to: '/user/dashboard', label: 'Dashboard', icon: FiGrid },
  { to: '/user/books', label: 'Books', icon: FiBook },
  { to: '/user/my-books', label: 'My Books', icon: FiHeart },
  { to: '/user/fines-reports', label: 'Fines & Reports', icon: FaIndianRupeeSign },
];

export default function Sidebar({ open, onClose }) {
  const { isAdmin } = useAuth();
  const links = isAdmin ? ADMIN_LINKS : USER_LINKS;

  return (
    <>
      {open && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <span className="sidebar-brand-dot" />
          <span>{APP_NAME}</span>
        </div>
        <nav className="sidebar-nav">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-settings">
          <NavLink
            to="/settings"
            onClick={onClose}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
            }
          >
            <FiSettings size={18} />
            <span>Settings</span>
          </NavLink>
        </div>

        <div className="sidebar-footer">v0.1 · mock data</div>
      </aside>
    </>
  );
}
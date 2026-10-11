import { useState, useRef, useEffect, useMemo } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { FiMenu, FiSearch, FiLogOut, FiUser, FiBook, FiX } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import NotificationDropdown from './NotificationDropdown';
import HeartDropdown from './HeartDropdown';
import { bookApi } from '../api';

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

  // Search
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [searching, setSearching] = useState(false);
  const searchRef = useRef(null);

  const title = TITLES[location.pathname] || 'Library';

  // Reset search on route change
  useEffect(() => {
    setQuery('');
    setResults([]);
    setShowResults(false);
  }, [location.pathname]);

  useEffect(() => {
    function onClick(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowResults(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  // Debounced search
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const res = await bookApi.getAll({ search: query, page: 1, size: 6 });
        setResults(res.items || []);
        setShowResults(true);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  const handleLogout = () => {
    logout();
    navigate('/signin', { replace: true });
  };

  const goToBook = (book) => {
    setShowResults(false);
    setQuery('');
    const base = user?.role === 'ADMIN' ? '/admin/books' : '/user/books';
    navigate(base, { state: { highlightBookId: book.id } });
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
        <button
          className="icon-btn header-menu-btn"
          onClick={onMenuClick}
          aria-label="Menu"
        >
          <FiMenu size={20} />
        </button>
        <h2 className="header-title">{title}</h2>
      </div>

      {/* Search */}
      <div className="header-search-wrap" ref={searchRef}>
        <div className="header-search">
          <FiSearch size={16} />
          <input
            placeholder="Search books..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => query && setShowResults(true)}
          />
          {query && (
            <button
              className="search-clear"
              onClick={() => {
                setQuery('');
                setResults([]);
                setShowResults(false);
              }}
              aria-label="Clear"
            >
              <FiX size={14} />
            </button>
          )}
        </div>

        {showResults && (query.trim() || searching) && (
          <div className="search-results">
            {searching ? (
              <div className="search-result-empty">Searching...</div>
            ) : results.length === 0 ? (
              <div className="search-result-empty">No books found</div>
            ) : (
              results.map((b) => (
                <button
                  key={b.id}
                  className="search-result-item"
                  onClick={() => goToBook(b)}
                >
                  <div className="search-result-cover">
                    {b.coverUrl ? (
                      <img src={b.coverUrl} alt={b.title} />
                    ) : (
                      <div className="search-result-cover-fallback">
                        <FiBook size={14} />
                      </div>
                    )}
                  </div>
                  <div className="search-result-main">
                    <div className="search-result-title">{b.title}</div>
                    <div className="search-result-sub">{b.author}</div>
                  </div>
                  <span
                    className={`badge-status ${
                      b.availableQty > 0 ? 'badge-success' : 'badge-danger'
                    }`}
                    style={{ fontSize: '9px', padding: '1px 6px' }}
                  >
                    {b.availableQty > 0 ? 'Available' : 'Out'}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <div className="header-actions">
        <HeartDropdown />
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
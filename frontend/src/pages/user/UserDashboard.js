import { useEffect, useMemo, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiBookOpen,
  FiClock,
  FiAlertCircle,
  FiDollarSign,
  FiArrowRight,
} from 'react-icons/fi';
import {
  ActivityFeed,
  BorrowMiniCard,
  ChartCard,
  EmptyState,
  ErrorState,
  ListCard,
  Loading,
  RankedListItem,
  StatCard,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { borrowApi, fineApi, wishlistApi } from '../../api';
import { formatCurrency, isOverdue } from '../../utils/formatters';
import { useNotifications } from '../../context/NotificationContext';

export default function UserDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { notify } = useNotifications();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [borrows, setBorrows] = useState([]);
  const [fines, setFines] = useState([]);
  const [wishlist, setWishlist] = useState([]);

  const load = async () => {
    if (!user?.id) return;
    setLoading(true);
    setError('');
    try {
      const [b, f, w] = await Promise.all([
        borrowApi.my(user.id),
        fineApi.my(user.id),
        wishlistApi.my(user.id),
      ]);
      setBorrows(b);
      setFines(f);
      setWishlist(w);
    } catch (e) {
      setError(e.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Alert user if their waive was accepted, declined, or paid
  useEffect(() => {
    if (fines.length === 0) return;

    // Get locally saved requested waives
    const requestedWaives = JSON.parse(localStorage.getItem('requested_waives') || '[]');
    if (requestedWaives.length === 0) return; // Nothing to check

    let hasChanges = false;

    requestedWaives.forEach((fineId) => {
      const fine = fines.find((f) => f.id === fineId);
      if (!fine) return;

      // Wait a tiny bit to let the UI mount completely before firing the toast
      setTimeout(() => {
        if (fine.status === 'WAIVED') {
          notify(`Your waive request for "${fine.book?.title}" was accepted!`, 'success');
        } else if (fine.status === 'PAID') {
          notify(`Your fine for "${fine.book?.title}" was marked as Paid.`, 'success');
        } else if (fine.status === 'PENDING' && !fine.waiveRequested) {
          notify(`Your waive request for "${fine.book?.title}" was declined by Admin.`, 'error');
        }
      }, 500); // 500ms delay

      hasChanges = true;
    });

    if (hasChanges) {
      localStorage.setItem('requested_waives', JSON.stringify([]));
    }
  }, [fines, notify]);

  // ---- Derived ----
  const activeBorrows = useMemo(
    () =>
      borrows
        .filter((b) => b.status !== 'RETURNED') // Grab anything not returned
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)), // earliest first
    [borrows]
  );

  const now = new Date();
  
  const overdue = activeBorrows.filter((b) => isOverdue(b.dueDate));
  
  const dueSoon = activeBorrows.filter((b) => {
    const due = new Date(b.dueDate);
    // Due in the future, but within the next 3 days
    const diffTime = due - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 3;
  });

  const minDueDays = dueSoon.length > 0 
    ? Math.min(...dueSoon.map(b => Math.ceil((new Date(b.dueDate) - now) / (1000 * 60 * 60 * 24))))
    : 0;
    
  const dueSoonHint = dueSoon.length > 0 ? `Within ${minDueDays} day${minDueDays === 1 ? '' : 's'}` : 'None';

  const pendingFines = fines.filter((f) => f.status === 'PENDING');
  const outstandingTotal = pendingFines.reduce((s, f) => s + f.amount, 0);

  // ---- Activity feed ----
  const activities = useMemo(() => {
    const list = [];
    const userName = user?.name?.split(' ')[0] || 'You';

    borrows.forEach((b) => {
      list.push({ type: 'borrow', title: b.book?.title, subtitle: `${userName} borrowed`, date: b.borrowDate });
      if (b.status === 'RETURNED' && b.returnDate) {
        list.push({ type: 'return', title: b.book?.title, subtitle: `${userName} returned`, date: b.returnDate });
      }
    });
    
    fines.forEach((f) => {
      list.push({ type: 'fine_issued', title: f.book?.title, subtitle: `Fine issued - ${formatCurrency(f.amount)}`, date: f.issuedDate });
      
      if (f.status === 'PAID' && f.paidDate) {
        list.push({ type: 'fine_paid', title: f.book?.title, subtitle: `${userName} paid ${formatCurrency(f.amount)}`, date: f.paidDate });
      }
      
      if (f.status === 'WAIVED') {
        list.push({ type: 'fine_waived', title: f.book?.title, subtitle: `Waived by Admin`, date: f.paidDate || f.issuedDate });
      }
      
      if (f.waiveRequested) {
        list.push({ type: 'waive_request', title: f.book?.title, subtitle: `${userName} requested waive`, date: f.issuedDate });
      }
    });
    
    wishlist.forEach((w) => {
      list.push({ type: 'wishlist_add', title: w.bookTitle, subtitle: `${userName} wishlisted`, date: w.addedAt });
    });
    
    return list;
  }, [borrows, fines, wishlist, user]);

  const myMostBorrowed = useMemo(() => {
    const counts = new Map();
    borrows.forEach((b) => {
      const id = b.book?.id ?? b.bookId;
      const title = b.book?.title;
      if (!id || !title) return;
      const entry = counts.get(id) || {
        bookId: id,
        title,
        author: b.book?.author,
        borrowCount: 0,
      };
      entry.borrowCount += 1;
      counts.set(id, entry);
    });
    return Array.from(counts.values())
      .sort((a, b) => b.borrowCount - a.borrowCount)
      .slice(0, 5);
  }, [borrows]);

  if (loading) return <Loading label="Loading your dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="page-container">
      <div className="user-welcome">
        <div>
          <h1 className="page-title mb-1">
            Welcome back, {user?.name?.split(' ')[0] || 'Reader'} 👋
          </h1>
          <p className="page-subtitle mb-0">
            Here's what's happening with your library activity.
          </p>
        </div>
        <div className="user-welcome-actions">
          <Link to="/user/books" className="btn btn-primary">
            Browse Books
          </Link>
          <Link to="/user/my-books" className="btn btn-outline-primary">
            My Books
          </Link>
        </div>
      </div>

      <div className="preview-grid-4col mb-5">
        <StatCard
          label="Currently Borrowed"
          value={activeBorrows.length}
          icon={FiBookOpen}
          tone="primary"
        />
        <StatCard
          label="Due Soon"
          value={dueSoon.length}
          icon={FiClock}
          tone="warning"
          hint={dueSoonHint}
        />
        <StatCard
          label="Overdue"
          value={overdue.length}
          icon={FiAlertCircle}
          tone="danger"
        />
        <StatCard
          label="Outstanding Fines"
          value={formatCurrency(outstandingTotal)}
          icon={FiDollarSign}
          tone="warning"
        />
      </div>

      <div className="section-head">
        <h3 className="section-title">Currently Borrowed</h3>
        {activeBorrows.length > 3 && (
          <Link to="/user/my-books" className="section-link">
            View all <FiArrowRight size={14} />
          </Link>
        )}
      </div>

      {activeBorrows.length === 0 ? (
        <div className="card-base mb-5">
          <EmptyState
            icon={FiBookOpen}
            title="No books out right now"
            message="Browse the catalog and borrow your first book."
            action={
              <Link to="/user/books" className="btn btn-primary">
                Browse Books
              </Link>
            }
          />
        </div>
      ) : (
        <div className="borrow-strip mb-5">
          {activeBorrows.slice(0, 3).map((b) => (
            <BorrowMiniCard
              key={b.id}
              borrow={b}
              onClick={() => navigate('/user/my-books')}
            />
          ))}
        </div>
      )}

      <div className="dashboard-grid-2">
        <ListCard title="Your Most Borrowed" subtitle="Books you return to">
          {myMostBorrowed.length === 0 ? (
            <EmptyState title="No borrows yet" message="Borrow a book to see your top picks." />
          ) : (
            myMostBorrowed.map((b, i) => (
              <RankedListItem
                key={b.bookId}
                rank={i + 1}
                title={b.title}
                subtitle={b.author}
                value={b.borrowCount}
                valueLabel={b.borrowCount === 1 ? 'borrow' : 'borrows'}
              />
            ))
          )}
        </ListCard>

        <ChartCard title="Recent Activity" subtitle="Your last 5 actions" height="auto">
          <ActivityFeed activities={activities} limit={5} />
        </ChartCard>
      </div>
    </div>
  );
}
import { useEffect, useMemo, useState } from 'react';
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
import { borrowApi, fineApi, reportApi, wishlistApi } from '../../api';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function UserDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [borrows, setBorrows] = useState([]);
  const [fines, setFines] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [mostBorrowed, setMostBorrowed] = useState([]);

  const load = async () => {
    if (!user?.id) return;
    setLoading(true);
    setError('');
    try {
      const [b, f, w, mb] = await Promise.all([
        borrowApi.my(user.id),
        fineApi.my(user.id),
        wishlistApi.my(user.id),
        reportApi.mostBorrowed(),
      ]);
      setBorrows(b);
      setFines(f);
      setWishlist(w);
      setMostBorrowed(mb);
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

  // ---- Derived ----
  const activeBorrows = useMemo(
    () =>
      borrows
        .filter((b) => b.status === 'BORROWED')
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)), // earliest first
    [borrows]
  );

  const now = new Date();
  const inThreeDays = new Date();
  inThreeDays.setDate(inThreeDays.getDate() + 3);

  const overdue = activeBorrows.filter((b) => new Date(b.dueDate) < now);
  const dueSoon = activeBorrows.filter(
    (b) => new Date(b.dueDate) >= now && new Date(b.dueDate) <= inThreeDays
  );
  const pendingFines = fines.filter((f) => f.status === 'PENDING');
  const outstandingTotal = pendingFines.reduce((s, f) => s + f.amount, 0);

  // ---- Activity feed: merge borrows + fines + wishlist into one timeline ----
  const activities = useMemo(() => {
    const list = [];

    borrows.forEach((b) => {
      list.push({
        type: 'borrow',
        title: b.book?.title,
        subtitle: 'Borrowed',
        date: b.borrowDate,
      });
      if (b.status === 'RETURNED' && b.returnDate) {
        list.push({
          type: 'return',
          title: b.book?.title,
          subtitle: 'Returned',
          date: b.returnDate,
        });
      }
    });

    fines.forEach((f) => {
      list.push({
        type: 'fine_issued',
        title: f.book?.title,
        subtitle: `Fine issued · ${formatCurrency(f.amount)}`,
        date: f.issuedDate,
      });
      if (f.status === 'PAID' && f.paidDate) {
        list.push({
          type: 'fine_paid',
          title: f.book?.title,
          subtitle: `Paid ${formatCurrency(f.amount)}`,
          date: f.paidDate,
        });
      }
      if (f.status === 'WAIVED') {
        list.push({
          type: 'fine_waived',
          title: f.book?.title,
          subtitle: `Waived ${formatCurrency(f.amount)}`,
          date: f.issuedDate,
        });
      }
      if (f.waiveRequested) {
        list.push({
          type: 'waive_request',
          title: f.book?.title,
          subtitle: 'Waive requested',
          date: f.issuedDate,
        });
      }
    });

    wishlist.forEach((w) => {
      list.push({
        type: 'wishlist_add',
        title: w.bookTitle,
        subtitle: 'Added to wishlist',
        date: w.addedAt,
      });
    });

    return list.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [borrows, fines, wishlist]);

  if (loading) return <Loading label="Loading your dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="page-container">
      {/* Welcome strip */}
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

      {/* 4 stat cards */}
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
          hint="Within 3 days"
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

      {/* Currently Borrowed — earliest due first */}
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

      {/* Reports row: Most Borrowed | Recent Activity */}
      <div className="dashboard-grid-2">
        <ListCard title="Most Borrowed Books" subtitle="Top picks across the library">
          {mostBorrowed.slice(0, 5).map((b, i) => (
            <RankedListItem
              key={b.bookId}
              rank={i + 1}
              title={b.title}
              subtitle={b.author}
              value={b.borrowCount}
              valueLabel="borrows"
            />
          ))}
        </ListCard>

        <ChartCard title="Recent Activity" subtitle="Your last 5 actions" height="auto">
          <ActivityFeed activities={activities} limit={5} />
        </ChartCard>
      </div>
    </div>
  );
}
import { useEffect, useMemo, useState } from 'react';
import {
  FiBookOpen,
  FiClock,
  FiCheckCircle,
  FiUser,
  FiTag,
  FiCornerUpLeft,
  FiEye,
} from 'react-icons/fi';
import {
  BookDetails,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FineDetailsModal,
  Loading,
  SummaryCard,
  WishlistTable,
} from '../../components';
import { borrowApi, fineApi, wishlistApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { formatCurrency, formatDate, isOverdue } from '../../utils/formatters';

const STATUS_BADGE_CLASS = {
  Borrowed: 'badge-info',
  Overdue: 'badge-danger',
  Returned: 'badge-success',
  'Fine Paid': 'badge-muted',
  'Fine Waived': 'badge-muted',
};

export default function UserMyBooks() {
  const { user } = useAuth();
  const { notify } = useNotifications();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [borrows, setBorrows] = useState([]);
  const [fines, setFines] = useState([]);
  const [wishlist, setWishlist] = useState([]);

  const [activeTab, setActiveTab] = useState('current');
  const [detailsBook, setDetailsBook] = useState(null);

  const [returnTarget, setReturnTarget] = useState(null);
  const [returning, setReturning] = useState(false);
  const [modalFine, setModalFine] = useState(null);
  const [pendingReturn, setPendingReturn] = useState(null);
  const [acting, setActing] = useState(false);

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
      setError(e.message || 'Failed to load your books');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const fineByBorrow = useMemo(() => {
    const m = new Map();
    fines.forEach((f) => m.set(f.borrowId, f));
    return m;
  }, [fines]);

  // Include OVERDUE in the current list
  const current = useMemo(
    () =>
      borrows
        .filter((b) => b.status === 'BORROWED' || b.status === 'OVERDUE')
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
        .map((b) => ({ ...b, fine: fineByBorrow.get(b.id) })),
    [borrows, fineByBorrow]
  );

  const history = useMemo(
    () =>
      borrows
        .filter((b) => b.status === 'RETURNED')
        .sort((a, b) => new Date(b.returnDate) - new Date(a.returnDate))
        .map((b) => ({ ...b, fine: fineByBorrow.get(b.id) })),
    [borrows, fineByBorrow]
  );

  const overdue = current.filter((b) => isOverdue(b.dueDate));

  const borrowedBookIds = useMemo(
    () => new Set(current.map((b) => b.bookId)),
    [current]
  );

  const stats = useMemo(() => {
    const totalBorrowed = borrows.length;
    const currentCount = current.length;

    const catCounts = {};
    borrows.forEach((b) => {
      const c = b.book?.category || b.bookCategory;
      if (c) catCounts[c] = (catCounts[c] || 0) + 1;
    });
    const topCategory =
      Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';

    const authCounts = {};
    borrows.forEach((b) => {
      const a = b.book?.author || b.bookAuthor;
      if (a) authCounts[a] = (authCounts[a] || 0) + 1;
    });
    const topAuthor =
      Object.entries(authCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';

    return { totalBorrowed, currentCount, topCategory, topAuthor };
  }, [borrows, current]);

  const handleReturnClick = async (borrow) => {
    const od = isOverdue(borrow.dueDate);
    if (!od) {
      setReturnTarget(borrow);
      return;
    }
    setActing(true);
    try {
      let fine = borrow.fine;
      if (!fine) {
        await load();
        fine = fines.find(f => f.borrowId === borrow.id);
      }
      if (fine) {
        setPendingReturn(borrow);
        setModalFine(fine);
      } else {
        notify(`Could not issue fine`, 'error');
      }
    } catch (e) {
      notify(e.message || 'Could not open fine', 'error');
    } finally {
      setActing(false);
    }
  };

  const handleReturnConfirm = async () => {
    if (!returnTarget) return;
    setReturning(true);
    try {
      await borrowApi.return(returnTarget.id);
      notify(`"${returnTarget.book?.title}" returned`, 'success');
      setReturnTarget(null);
      await load();
    } catch (e) {
      notify(e.message || 'Return failed', 'error');
    } finally {
      setReturning(false);
    }
  };

  const handlePay = async (fine) => {
    setActing(true);
    try {
      const paid = await fineApi.pay(fine.id);
      setFines((prev) =>
        prev.map((f) => (f.id === paid.id ? { ...f, ...paid } : f))
      );
      
      let borrowToReturn = pendingReturn;
      if (!borrowToReturn) {
        borrowToReturn = borrows.find((b) => b.id === fine.borrowId && b.status !== 'RETURNED');
      }

      if (borrowToReturn) {
        await borrowApi.return(borrowToReturn.id);
        notify(`"${borrowToReturn.book?.title}" returned & fine paid`, 'success');
        setPendingReturn(null);
      } else {
        notify(`Fine of ${formatCurrency(fine.amount)} paid`, 'success');
      }
      setModalFine(null);
      await load();
    } catch (e) {
      notify(e.message || 'Payment failed', 'error');
    } finally {
      setActing(false);
    }
  };

  const handleRequestWaive = async (fine) => {
    setActing(true);
    try {
      const updated = await fineApi.requestWaive(fine.id);
      setFines((prev) =>
        prev.map((f) => (f.id === updated.id ? { ...f, ...updated } : f))
      );
      notify('Waive request sent to admin', 'info');
      // Book stays out - admin decides
      setPendingReturn(null);
      setModalFine(null);
    } catch (e) {
      notify(e.message || 'Request failed', 'error');
    } finally {
      setActing(false);
    }
  };

  if (loading) return <Loading label="Loading your books..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="page-container">
      <div className="mb-4">
        <h1 className="page-title">My Books</h1>
        <p className="page-subtitle mb-0">
          Track your current borrows, wishlist, and reading history.
        </p>
      </div>

      <div className="preview-grid-2col mb-5">
        <SummaryCard
          label="Total Borrowed"
          value={stats.totalBorrowed}
          sub="All-time borrows"
          tone="primary"
          icon={FiBookOpen}
        />
        <SummaryCard
          label="Currently Borrowed"
          value={stats.currentCount}
          sub={overdue.length ? `${overdue.length} overdue` : 'All on time'}
          tone="accent"
          icon={FiClock}
        />
        <SummaryCard
          label="Most Borrowed Category"
          value={stats.topCategory}
          sub="Your favourite genre"
          tone="success"
          icon={FiTag}
        />
        <SummaryCard
          label="Most Read Author"
          value={stats.topAuthor}
          sub="Your top pick"
          tone="warning"
          icon={FiUser}
        />
      </div>

      {/* TABS */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'current' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('current')}
        >
          Current Borrows
          {current.length > 0 && <span className="tab-count">{current.length}</span>}
        </button>
        <button
          className={`tab ${activeTab === 'wishlist' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('wishlist')}
        >
          Wishlist
          {wishlist.length > 0 && <span className="tab-count">{wishlist.length}</span>}
        </button>
        <button
          className={`tab ${activeTab === 'history' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          History
          {history.length > 0 && <span className="tab-count">{history.length}</span>}
        </button>
      </div>

      {/* --- CURRENT BORROWS --- */}
      {activeTab === 'current' && (
        <>
          {current.length === 0 ? (
            <EmptyState
              icon={FiBookOpen}
              title="No active borrows"
              message="Borrow a book from the catalog to see it here."
            />
          ) : (
            <div className="borrow-grid">
              {current.map((b) => {
                const od = isOverdue(b.dueDate);
                const fine = b.fine;
                const isPaid = fine?.status === 'PAID';
                const isWaived = fine?.status === 'WAIVED';
                const statusText = isPaid
                  ? 'Fine Paid'
                  : isWaived
                  ? 'Fine Waived'
                  : od
                  ? 'Overdue'
                  : 'Borrowed';
                const statusCls = isPaid || isWaived
                  ? 'badge-muted'
                  : od
                  ? 'badge-danger'
                  : 'badge-info';

                return (
                  <div
                    key={b.id}
                    className={`borrow-card ${od && !isPaid && !isWaived ? 'borrow-card-overdue' : ''}`}
                  >
                    <div className="borrow-card-cover">
                      {b.book?.coverUrl ? (
                        <img src={b.book.coverUrl} alt={b.book.title} />
                      ) : (
                        <div className="borrow-card-cover-fallback">
                          <FiBookOpen size={24} />
                        </div>
                      )}
                    </div>

                    <div className="borrow-card-body">
                      <h4 className="borrow-card-title">{b.book?.title}</h4>
                      <p className="borrow-card-author">{b.book?.author}</p>

                      <div className="borrow-card-meta">
                        <div>
                          <span className="detail-label">Borrowed</span>
                          <span className="detail-value">{formatDate(b.borrowDate)}</span>
                        </div>
                        <div>
                          <span className="detail-label">Due</span>
                          <span className="detail-value">{formatDate(b.dueDate)}</span>
                        </div>
                      </div>

                      <span className={`badge-status ${statusCls}`}>{statusText}</span>

                      <div className="borrow-card-actions">
                        <button
                          className="btn-ghost book-action-icon"
                          onClick={() => setDetailsBook(b.book)}
                        >
                          <FiEye size={14} /> Details
                        </button>
                        {!isPaid && !isWaived && (
                          <button
                            className="btn-accent book-action-icon"
                            onClick={() => handleReturnClick(b)}
                            disabled={acting}
                          >
                            <FiCornerUpLeft size={14} /> Return
                          </button>
                        )}
                        {(isPaid || isWaived) && (
                          <button
                            className="btn-ghost book-action-icon"
                            onClick={() => {
                              setPendingReturn(null);
                              setModalFine(fine);
                            }}
                          >
                            <FiEye size={14} /> View fine
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* --- WISHLIST --- */}
      {activeTab === 'wishlist' && (
        <WishlistTable
          borrowedBookIds={borrowedBookIds}
          onBorrowed={load}
        />
      )}

      {/* --- HISTORY (Updated to match Active Circulation Table) --- */}
      {activeTab === 'history' && (
        <>
          {history.length === 0 ? (
            <EmptyState
              icon={FiCheckCircle}
              title="No history yet"
              message="Returned books will show up here."
            />
          ) : (
            <div className="table-responsive">
              <table className="table-base">
                <thead>
                  <tr>
                    <th style={{ width: 60 }}></th>
                    <th>Book</th>
                    <th style={{ width: 130 }}>Borrowed</th>
                    <th style={{ width: 130 }}>Due Date</th>
                    <th style={{ width: 130 }}>Status</th>
                    <th style={{ width: 100 }}>Fine</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((b) => {
                    const isPaid = b.fine?.status === 'PAID';
                    const isWaived = b.fine?.status === 'WAIVED';
                    const statusText = isPaid ? 'Fine Paid' : isWaived ? 'Fine Waived' : 'Returned';
                    const statusCls = STATUS_BADGE_CLASS[statusText] || 'badge-success';

                    return (
                      <tr key={b.id}>
                        <td>
                          <div className="wishlist-thumb">
                            {b.book?.coverUrl ? (
                              <img src={b.book.coverUrl} alt={b.book.title} />
                            ) : (
                              <div className="wishlist-thumb-fallback">
                                <FiBookOpen size={16} />
                              </div>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="cell-name">{b.book?.title}</div>
                          <div className="cell-sub">{b.book?.author}</div>
                        </td>
                        <td className="text-muted-sm">{formatDate(b.borrowDate)}</td>
                        <td className="text-muted-sm">{formatDate(b.dueDate)}</td>
                        <td>
                          <span className={`badge-status ${statusCls}`}>{statusText}</span>
                        </td>
                        <td>
                          {(isPaid || isWaived) && b.fine && (
                            <button
                              className="btn-ghost d-inline-flex align-items-center gap-1"
                              style={{ whiteSpace: 'nowrap' }}
                              onClick={() => {
                                setPendingReturn(null);
                                setModalFine(b.fine);
                              }}
                              title="View fine"
                            >
                              <FiEye size={14} /> View fine
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <BookDetails
        open={!!detailsBook}
        onClose={() => setDetailsBook(null)}
        book={detailsBook}
      />

      <ConfirmDialog
        open={!!returnTarget}
        onClose={() => setReturnTarget(null)}
        onConfirm={handleReturnConfirm}
        title="Return this book?"
        message={
          returnTarget
            ? `"${returnTarget.book?.title}" will be marked returned and go back to the catalog.`
            : ''
        }
        confirmLabel="Return"
        tone="primary"
        loading={returning}
      />

      <FineDetailsModal
        open={!!modalFine}
        onClose={() => {
          setModalFine(null);
          setPendingReturn(null);
        }}
        fine={modalFine}
        isAdmin={false}
        acting={acting}
        onPay={handlePay}
        onRequestWaive={handleRequestWaive}
      />
    </div>
  );
}
import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiBook,
  FiUser,
  FiTag,
  FiAlertTriangle,
  FiXCircle,
  FiBookOpen,
  FiCheck,
  FiEye,
  FiCornerUpLeft,
  FiHeart,
} from 'react-icons/fi';
import {
  BookCard,
  BookDetails,
  BookFormModal,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FilterBar,
  Loading,
  Pagination,
  SearchBar,
  TrendingSection,
  WishlistTable,
  FineDetailsModal,
} from '../../components';
import { bookApi, borrowApi, reportApi, fineApi } from '../../api';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import { mockCategories } from '../../mock/books';
import { formatDate, isOverdue, formatCurrency } from '../../utils/formatters';

const PAGE_SIZE = 6;

const STATUS_BADGE_CLASS = {
  Borrowed: 'badge-info',
  Overdue: 'badge-danger',
  Returned: 'badge-success',
  'Fine Paid': 'badge-muted',
  'Fine Waived': 'badge-muted',
};

export default function AdminBooks() {
  const location = useLocation();
  const { notify } = useNotifications();
  const { user } = useAuth();
  const { has: hasInWishlist, toggle: toggleWishlist, wishlistIds } = useWishlist();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [books, setBooks] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [trending, setTrending] = useState([]);

  // Admin's own borrowing + wishlist
  const [myBorrows, setMyBorrows] = useState([]);
  const [fines, setFines] = useState([]);
  const [borrowingId, setBorrowingId] = useState(null);
  const [wishlistingId, setWishlistingId] = useState(null);

  // Tabs & Modals
  const [activeTab, setActiveTab] = useState('browse'); // browse | wishlist | history
  const [detailsBook, setDetailsBook] = useState(null);
  
  const [returnTarget, setReturnTarget] = useState(null);
  const [returning, setReturning] = useState(false);
  
  const [modalFine, setModalFine] = useState(null);
  const [pendingReturn, setPendingReturn] = useState(null);
  const [acting, setActing] = useState(false);

  // Global stats
  const [globalStats, setGlobalStats] = useState({
    total: 0,
    outOfStock: 0,
    low: 0,
    authors: 0,
    categories: 0,
  });

  // Filters
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ category: '', availability: '' });
  const [sortBy, setSortBy] = useState('title');
  const [sortDir, setSortDir] = useState('asc');

  // CRUD modals
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchBooks = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await bookApi.getAll({
        search,
        category: filters.category,
        availability: filters.availability,
        page,
        size: PAGE_SIZE,
        sortBy,
        dir: sortDir,
      });
      setBooks(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (e) {
      setError(e.message || 'Failed to load books');
    } finally {
      setLoading(false);
    }
  };

  const fetchGlobalStats = async () => {
    try {
      const all = await bookApi.getAll({ page: 1, size: 9999, sortBy: 'title', dir: 'asc' });
      const items = all.items || [];
      const outOfStock = items.filter((b) => b.availableQty === 0).length;
      const low = items.filter((b) => b.availableQty > 0 && b.availableQty <= 2).length;
      const authors = new Set(items.map((b) => b.author).filter(Boolean)).size;
      const categories = new Set(items.map((b) => b.category).filter(Boolean)).size;
      setGlobalStats({ total: items.length, outOfStock, low, authors, categories });
    } catch {}
  };

  const fetchMyState = async () => {
    if (!user?.id) return;
    try {
      const [b, f] = await Promise.all([
        borrowApi.my(user.id),
        fineApi.my(user.id)
      ]);
      setMyBorrows(b);
      setFines(f);
    } catch {}
  };

  useEffect(() => {
    reportApi.trendingBooks().then(setTrending).catch(() => {});
    fetchGlobalStats();
    fetchMyState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

    // Watch for Header Search or Wishlist click
  useEffect(() => {
    if (location.state?.openBookId) {
      bookApi.getById(location.state.openBookId).then((b) => {
        if (b) setDetailsBook(b);
      });
      window.history.replaceState({}, document.title);
    }
    if (location.state?.openWishlistTab) {
      setActiveTab('wishlist');
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  useEffect(() => {
    fetchBooks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filters.category, filters.availability, sortBy, sortDir, page]);

  useEffect(() => {
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filters.category, filters.availability, sortBy, sortDir]);

  // ---- My borrows derived ----
  const fineByBorrow = useMemo(() => {
    const m = new Map();
    fines.forEach((f) => m.set(f.borrowId, f));
    return m;
  }, [fines]);

  const myActiveBorrows = useMemo(
    () =>
      myBorrows
        .filter((b) => b.status === 'BORROWED' || b.status === 'OVERDUE')
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
        .map((b) => ({ ...b, fine: fineByBorrow.get(b.id) })),
    [myBorrows, fineByBorrow]
  );

  const myHistory = useMemo(
    () =>
      myBorrows
        .filter((b) => b.status === 'RETURNED')
        .sort((a, b) => new Date(b.returnDate) - new Date(a.returnDate))
        .map((b) => ({ ...b, fine: fineByBorrow.get(b.id) })),
    [myBorrows, fineByBorrow]
  );

  const myBorrowedIds = useMemo(
    () => new Set(myActiveBorrows.map((b) => b.bookId)),
    [myActiveBorrows]
  );

  // ---- Actions ----
  const handleBorrow = async (book) => {
    if (!user?.id) return;
    setBorrowingId(book.id);
    try {
      await borrowApi.create(user.id, book.id);
      notify(`You borrowed "${book.title}"`, 'success');
      await Promise.all([fetchBooks(), fetchMyState(), fetchGlobalStats()]);
    } catch (e) {
      notify(e.message || 'Failed to borrow', 'error');
    } finally {
      setBorrowingId(null);
    }
  };

  const handleWishlistToggle = async (book) => {
    if (!user?.id) return;
    setWishlistingId(book.id);
    try {
      const { action } = await toggleWishlist(book.id);
      notify(
        action === 'added'
          ? `Added "${book.title}" to wishlist`
          : `Removed "${book.title}" from wishlist`,
        action === 'added' ? 'success' : 'info'
      );
    } catch (e) {
      notify(e.message || 'Wishlist update failed', 'error');
    } finally {
      setWishlistingId(null);
    }
  };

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
        await fetchMyState();
        fine = fines.find(f => f.borrowId === borrow.id);
      }
      if (fine) {
        setPendingReturn(borrow);
        setModalFine(fine);
      } else {
        notify('Could not issue fine', 'error');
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
      await Promise.all([fetchBooks(), fetchMyState()]);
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
      setFines((prev) => prev.map((f) => (f.id === paid.id ? { ...f, ...paid } : f)));
      
      let borrowToReturn = pendingReturn;
      if (!borrowToReturn) {
        borrowToReturn = myBorrows.find((b) => b.id === fine.borrowId && b.status !== 'RETURNED');
      }

      if (borrowToReturn) {
        await borrowApi.return(borrowToReturn.id);
        notify(`"${borrowToReturn.book?.title}" returned & fine paid`, 'success');
        setPendingReturn(null);
      } else {
        notify(`Fine of ${formatCurrency(fine.amount)} marked paid`, 'success');
      }
      setModalFine(null);
      await Promise.all([fetchBooks(), fetchMyState()]);
    } catch (e) {
      notify(e.message || 'Payment failed', 'error');
    } finally {
      setActing(false);
    }
  };

  const handleWaive = async (fine) => {
    setActing(true);
    try {
      const waived = await fineApi.waive(fine.id);
      setFines((prev) => prev.map((f) => (f.id === waived.id ? { ...f, ...waived } : f)));
      
      let borrowToReturn = pendingReturn;
      if (!borrowToReturn) {
        borrowToReturn = myBorrows.find((b) => b.id === fine.borrowId && b.status !== 'RETURNED');
      }

      if (borrowToReturn) {
        await borrowApi.return(borrowToReturn.id);
        notify(`"${borrowToReturn.book?.title}" returned & fine waived`, 'success');
        setPendingReturn(null);
      } else {
        notify(`Fine waived`, 'success');
      }
      setModalFine(null);
      await Promise.all([fetchBooks(), fetchMyState()]);
    } catch (e) {
      notify(e.message || 'Waive failed', 'error');
    } finally {
      setActing(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (book) => {
    setEditing(book);
    setFormOpen(true);
  };

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      if (editing) {
        await bookApi.update(editing.id, payload);
        notify(`"${payload.title}" updated`, 'success');
      } else {
        await bookApi.create(payload);
        notify(`"${payload.title}" added to library`, 'success');
      }
      setFormOpen(false);
      setEditing(null);
      await Promise.all([fetchBooks(), fetchGlobalStats()]);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await bookApi.remove(deleteTarget.id);
      notify(`"${deleteTarget.title}" deactivated`, 'success');
      setDeleteTarget(null);
      await Promise.all([fetchBooks(), fetchGlobalStats()]);
    } catch (e) {
      notify(e.message || 'Failed to delete', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filteredStats = useMemo(() => {
    const outOfStock = books.filter((b) => b.availableQty === 0).length;
    const low = books.filter((b) => b.availableQty > 0 && b.availableQty <= 2).length;
    return { outOfStock, low };
  }, [books]);

  const renderCardActions = (b) => {
    const alreadyBorrowed = myBorrowedIds.has(b.id);
    const outOfStock = b.availableQty === 0;
    const canBorrow = !alreadyBorrowed && !outOfStock && b.active;

    return (
      <div className="book-action-rows">
        <div className="book-action-row">
          <button
            className={`btn-accent ${!canBorrow ? 'btn-disabled' : ''}`}
            onClick={() => canBorrow && handleBorrow(b)}
            disabled={!canBorrow || borrowingId === b.id}
            title={
              alreadyBorrowed
                ? "You're already borrowing this"
                : outOfStock
                ? 'Out of stock'
                : 'Borrow this book'
            }
          >
            {borrowingId === b.id ? (
              'Borrowing...'
            ) : alreadyBorrowed ? (
              <>
                <FiCheck size={14} /> Borrowed
              </>
            ) : (
              <>
                <FiBookOpen size={14} /> Borrow
              </>
            )}
          </button>
          <button
            className="btn-ghost book-action-icon"
            onClick={() => setDetailsBook(b)}
            title="View details"
          >
            <FiEye size={14} /> Details
          </button>
        </div>

        <div className="book-action-row book-action-row-split">
          <button
            className="btn-ghost book-action-icon"
            onClick={() => openEdit(b)}
            title="Edit"
          >
            <FiEdit2 size={14} /> Edit
          </button>
          <button
            className="btn-ghost text-danger book-action-icon"
            onClick={() => setDeleteTarget(b)}
            title="Delete"
          >
            <FiTrash2 size={14} /> Delete
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="page-container">
      <div className="d-flex align-items-start justify-content-between gap-3 mb-4 flex-wrap">
        <div>
          <h1 className="page-title">Books</h1>
          <p className="page-subtitle mb-0">
            Manage the catalog, borrow for yourself, or lend to members.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <FiPlus size={16} className="me-1" /> Add Book
        </button>
      </div>

      <TrendingSection books={trending} onViewDetails={setDetailsBook} limit={4} />

      <div className="layout-80-20 mb-5">
        {/* LEFT 80% */}
        <div>
          <div className="card-base mb-4">
            <div className="mb-3">
              <SearchBar
                value={search}
                onChange={setSearch}
                placeholder="Search by title, author, or ISBN..."
              />
            </div>
            <FilterBar
              filters={[
                { key: 'category', label: 'Category', options: mockCategories },
                {
                  key: 'availability',
                  label: 'Availability',
                  options: ['Available', 'Out of stock'],
                },
              ]}
              values={filters}
              onChange={(k, v) => setFilters((p) => ({ ...p, [k]: v }))}
              sortOptions={[
                { value: 'title', label: 'Title' },
                { value: 'author', label: 'Author' },
                { value: 'price', label: 'Price' },
                { value: 'availableQty', label: 'Availability' },
              ]}
              sortValue={sortBy}
              sortDir={sortDir}
              onSortChange={setSortBy}
              onSortDirChange={setSortDir}
            />
          </div>

          {loading ? (
            <Loading label="Loading books..." />
          ) : error ? (
            <ErrorState message={error} onRetry={fetchBooks} />
          ) : books.length === 0 ? (
            <EmptyState
              icon={FiBook}
              title="No books found"
              message="Try adjusting your search or filters."
              action={
                <button className="btn btn-primary" onClick={openCreate}>
                  Add your first book
                </button>
              }
            />
          ) : (
            <>
              <div className="book-grid">
                {books.map((b) => (
                  <BookCard
                    key={b.id}
                    book={b}
                    onViewDetails={setDetailsBook}
                    actions={renderCardActions(b)}
                    wishlistState={{
                      inWishlist: hasInWishlist(b.id),
                      onClick: handleWishlistToggle,
                      disabled: wishlistingId === b.id,
                    }}
                  />
                ))}
              </div>
              <Pagination page={page} totalPages={totalPages} onChange={setPage} />
            </>
          )}
        </div>

        {/* RIGHT 20% */}
        <aside className="side-rail">
          <h4 className="chart-title">Current View</h4>
          <div className="quick-stat-row">
            <div className="quick-stat">
              <span className="quick-stat-label">Matching</span>
              <span className="quick-stat-value">{total}</span>
            </div>
            <div className="quick-stat">
              <span className="quick-stat-label">Out of stock</span>
              <span className="quick-stat-value text-danger">
                {filteredStats.outOfStock}
              </span>
            </div>
            <div className="quick-stat">
              <span className="quick-stat-label">Low stock</span>
              <span className="quick-stat-value text-warning">
                {filteredStats.low}
              </span>
            </div>
          </div>

          <h4 className="chart-title">Catalog</h4>
          <div className="quick-stat-row">
            <div className="quick-stat">
              <span className="quick-stat-label">
                <FiBook size={12} /> Total books
              </span>
              <span className="quick-stat-value">{globalStats.total}</span>
            </div>
            <div className="quick-stat">
              <span className="quick-stat-label">
                <FiUser size={12} /> Authors
              </span>
              <span className="quick-stat-value">{globalStats.authors}</span>
            </div>
            <div className="quick-stat">
              <span className="quick-stat-label">
                <FiTag size={12} /> Categories
              </span>
              <span className="quick-stat-value">{globalStats.categories}</span>
            </div>
            <div className="quick-stat">
              <span className="quick-stat-label">
                <FiXCircle size={12} /> Out of stock
              </span>
              <span className="quick-stat-value text-danger">
                {globalStats.outOfStock}
              </span>
            </div>
            <div className="quick-stat">
              <span className="quick-stat-label">
                <FiAlertTriangle size={12} /> Low stock
              </span>
              <span className="quick-stat-value text-warning">
                {globalStats.low}
              </span>
            </div>
          </div>

          <h4 className="chart-title">Your Activity</h4>
          <div className="quick-stat-row">
            <div className="quick-stat">
              <span className="quick-stat-label">
                <FiBookOpen size={12} /> Borrowed
              </span>
              <span className="quick-stat-value">{myBorrowedIds.size}</span>
            </div>
            <div className="quick-stat">
              <span className="quick-stat-label">
                <FiHeart size={12} /> Wishlisted
              </span>
              <span className="quick-stat-value">{wishlistIds.size}</span>
            </div>
          </div>

          <h4 className="chart-title">Actions</h4>
          <button className="btn btn-primary w-100" onClick={openCreate}>
            <FiPlus size={14} className="me-1" /> Add New Book
          </button>
        </aside>
      </div>

      {/* --- FULL WIDTH TABS SECTION --- */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'browse' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('browse')}
        >
          Your Borrows
          {myActiveBorrows.length > 0 && (
            <span className="tab-count">{myActiveBorrows.length}</span>
          )}
        </button>
        <button
          className={`tab ${activeTab === 'wishlist' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('wishlist')}
        >
          Wishlist
          {wishlistIds.size > 0 && (
            <span className="tab-count">{wishlistIds.size}</span>
          )}
        </button>
        <button
          className={`tab ${activeTab === 'history' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          History
          {myHistory.length > 0 && (
            <span className="tab-count">{myHistory.length}</span>
          )}
        </button>
      </div>

      {/* Your Borrows Tab */}
      {activeTab === 'browse' && (
        <>
          {myActiveBorrows.length === 0 ? (
            <EmptyState
              icon={FiBookOpen}
              title="No active borrows"
              message="Borrow a book from the grid above to see it here."
            />
          ) : (
            <div className="borrow-grid">
              {myActiveBorrows.map((b) => {
                const od = isOverdue(b.dueDate);
                const fine = b.fine;
                const isPaid = fine?.status === 'PAID';
                const isWaived = fine?.status === 'WAIVED';
                const statusText = isPaid ? 'Fine Paid' : isWaived ? 'Fine Waived' : od ? 'Overdue' : 'Borrowed';
                const statusCls = isPaid || isWaived ? 'badge-muted' : od ? 'badge-danger' : 'badge-info';

                return (
                  <div key={b.id} className={`borrow-card ${od && !isPaid && !isWaived ? 'borrow-card-overdue' : ''}`}>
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
                          <span className={`detail-value ${od ? 'text-danger fw-bold' : ''}`}>
                            {formatDate(b.dueDate)}
                          </span>
                        </div>
                      </div>
                      <span className={`badge-status ${statusCls}`}>{statusText}</span>
                      <div className="borrow-card-actions">
                        <button className="btn-ghost book-action-icon" onClick={() => setDetailsBook(b.book)}>
                          <FiEye size={14} /> Details
                        </button>
                        {!isPaid && !isWaived && (
                          <button className="btn-accent book-action-icon" onClick={() => handleReturnClick(b)}>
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

      {/* Wishlist Tab */}
      {activeTab === 'wishlist' && (
        <WishlistTable
          borrowedBookIds={myBorrowedIds}
          onBorrowed={fetchMyState}
        />
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <>
          {myHistory.length === 0 ? (
            <EmptyState
              icon={FiCheck}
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
                  {myHistory.map((b) => {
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

      {/* Details Modal */}
      <BookDetails
        open={!!detailsBook}
        onClose={() => setDetailsBook(null)}
        book={detailsBook}
        actions={
          detailsBook ? (
            <>
              <button className="btn-ghost" onClick={() => setDetailsBook(null)}>
                Close
              </button>
              <button
                className={`btn-ghost ${hasInWishlist(detailsBook.id) ? 'text-danger' : ''}`}
                onClick={() => handleWishlistToggle(detailsBook)}
                disabled={wishlistingId === detailsBook.id}
              >
                <FiHeart size={14} className="me-1" fill={hasInWishlist(detailsBook.id) ? 'currentColor' : 'none'} />
                {hasInWishlist(detailsBook.id) ? 'Wishlisted' : 'Wishlist'}
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  openEdit(detailsBook);
                  setDetailsBook(null);
                }}
              >
                <FiEdit2 size={14} className="me-1" /> Edit
              </button>

              {(() => {
                const alreadyBorrowed = myBorrowedIds.has(detailsBook.id);
                const outOfStock = detailsBook.availableQty === 0;
                const canBorrow = !alreadyBorrowed && !outOfStock && detailsBook.active;
                return (
                  <button
                    className="btn-accent"
                    onClick={() => {
                      if (canBorrow) {
                        handleBorrow(detailsBook);
                        setDetailsBook(null);
                      }
                    }}
                    disabled={!canBorrow}
                  >
                    {alreadyBorrowed ? (
                      <><FiCheck size={14} className="me-1" /> Borrowed</>
                    ) : (
                      <><FiBookOpen size={14} className="me-1" /> Borrow</>
                    )}
                  </button>
                );
              })()}
            </>
          ) : null
        }
      />

      {/* Form Modal */}
      <BookFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSubmit}
        initial={editing}
        mode={editing ? 'edit' : 'create'}
        submitting={submitting}
      />

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Deactivate book?"
        message={`"${deleteTarget?.title}" will be marked inactive. Borrow history is preserved and it will be hidden from the catalog.`}
        confirmLabel="Deactivate"
        loading={deleting}
      />

      {/* Simple Return Confirm */}
      <ConfirmDialog
        open={!!returnTarget}
        onClose={() => setReturnTarget(null)}
        onConfirm={handleReturnConfirm}
        title="Return this book?"
        message={returnTarget ? `"${returnTarget.book?.title}" will be marked returned and go back to the catalog.` : ''}
        confirmLabel="Return"
        tone="primary"
        loading={returning}
      />

      {/* Fine Modal (For Overdue Returns & History) */}
      <FineDetailsModal
        open={!!modalFine}
        onClose={() => {
          setModalFine(null);
          setPendingReturn(null);
        }}
        fine={modalFine}
        isAdmin={true}
        acting={acting}
        onPay={handlePay}
        onWaive={handleWaive}
        onAcceptWaive={handleWaive}
        onDeclineWaive={() => {}} // Admin acting on own doesn't decline usually, but kept to prevent crash
      />
    </div>
  );
}
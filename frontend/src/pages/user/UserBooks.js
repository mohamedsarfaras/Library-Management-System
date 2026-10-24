import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  FiBook,
  FiBookOpen,
  FiCheck,
  FiHeart,
  FiEye,
  FiUser,
  FiTag,
  FiAlertTriangle,
  FiXCircle,
} from 'react-icons/fi';
import {
  BookCard,
  BookDetails,
  EmptyState,
  ErrorState,
  FilterBar,
  Loading,
  Pagination,
  SearchBar,
  TrendingSection,
} from '../../components';
import { bookApi, borrowApi, reportApi } from '../../api';
import { useWishlist } from '../../context/WishlistContext';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { mockCategories } from '../../mock/books';

const PAGE_SIZE = 6;

export default function UserBooks() {
  const { notify } = useNotifications();
  const { user } = useAuth();
  const location = useLocation();
  const {
    has: hasInWishlist,
    toggle: toggleWishlist,
    wishlistIds,
  } = useWishlist();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [books, setBooks] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [trending, setTrending] = useState([]);

  const [myBorrowedIds, setMyBorrowedIds] = useState(new Set());
  const [borrowingId, setBorrowingId] = useState(null);
  const [wishlistingId, setWishlistingId] = useState(null);

  const [globalStats, setGlobalStats] = useState({
    total: 0,
    outOfStock: 0,
    low: 0,
    authors: 0,
    categories: 0,
  });

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ category: '', availability: '' });
  const [sortBy, setSortBy] = useState('title');
  const [sortDir, setSortDir] = useState('asc');

  const [detailsBook, setDetailsBook] = useState(null);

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
      const b = await borrowApi.my(user.id);
      setMyBorrowedIds(
        new Set(b.filter((x) => x.status === 'BORROWED').map((x) => x.bookId))
      );
    } catch {}
  };

  useEffect(() => {
    reportApi.trendingBooks().then(setTrending).catch(() => {});
    fetchGlobalStats();
    fetchMyState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Watch for Header Search click
  useEffect(() => {
    if (location.state?.openBookId) {
      bookApi.getById(location.state.openBookId).then((b) => {
        if (b) setDetailsBook(b); // Opens the modal
      });
      window.history.replaceState({}, document.title); // Clear state so it doesn't re-open on refresh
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

  // ---------- Actions ----------
  const handleBorrow = async (book) => {
    if (!user?.id) return;
    setBorrowingId(book.id);
    try {
      await borrowApi.create(user.id, book.id);
      notify(`You borrowed "${book.title}"`, 'success');
      await fetchBooks();
      await fetchMyState();
      await fetchGlobalStats();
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
      </div>
    );
  };

  const filteredStats = useMemo(() => {
    const outOfStock = books.filter((b) => b.availableQty === 0).length;
    const low = books.filter((b) => b.availableQty > 0 && b.availableQty <= 2).length;
    return { outOfStock, low };
  }, [books]);

  return (
    <div className="page-container">
      <div className="d-flex align-items-start justify-content-between gap-3 mb-4 flex-wrap">
        <div>
          <h1 className="page-title">Browse Books</h1>
          <p className="page-subtitle mb-0">
            Explore the catalog — borrow, wishlist, and discover your next read.
          </p>
        </div>
      </div>

      <TrendingSection books={trending} onViewDetails={setDetailsBook} limit={4} />

      <div className="layout-80-20">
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
        </aside>
      </div>

      {/* Book details */}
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
                className={`btn-ghost ${
                  hasInWishlist(detailsBook.id) ? 'text-danger' : ''
                }`}
                onClick={() => handleWishlistToggle(detailsBook)}
              >
                <FiHeart
                  size={14}
                  className="me-1"
                  fill={hasInWishlist(detailsBook.id) ? 'currentColor' : 'none'}
                />
                {hasInWishlist(detailsBook.id) ? 'Wishlisted' : 'Wishlist'}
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
                      <>
                        <FiCheck size={14} className="me-1" /> Borrowed
                      </>
                    ) : (
                      <>
                        <FiBookOpen size={14} className="me-1" /> Borrow
                      </>
                    )}
                  </button>
                );
              })()}
            </>
          ) : null
        }
      />
    </div>
  );
}
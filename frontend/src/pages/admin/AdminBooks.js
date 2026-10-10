import { useEffect, useMemo, useState } from 'react';
import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiBook,
  FiUser,
  FiTag,
  FiAlertTriangle,
  FiXCircle,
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
} from '../../components';
import { bookApi, reportApi } from '../../api';
import { useNotifications } from '../../context/NotificationContext';
import { mockCategories } from '../../mock/books';

const PAGE_SIZE = 6;

export default function AdminBooks() {
  const { notify } = useNotifications();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [books, setBooks] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [trending, setTrending] = useState([]);

  // Global (all-books) stats for the rail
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

  // Modal state
  const [detailsBook, setDetailsBook] = useState(null);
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
      // Pull ALL books (no paging) to compute rail stats
      const all = await bookApi.getAll({ page: 1, size: 9999, sortBy: 'title', dir: 'asc' });
      const items = all.items || [];
      const outOfStock = items.filter((b) => b.availableQty === 0).length;
      const low = items.filter((b) => b.availableQty > 0 && b.availableQty <= 2).length;
      const authors = new Set(items.map((b) => b.author).filter(Boolean)).size;
      const categories = new Set(items.map((b) => b.category).filter(Boolean)).size;
      setGlobalStats({
        total: items.length,
        outOfStock,
        low,
        authors,
        categories,
      });
    } catch {
      // best-effort
    }
  };

  useEffect(() => {
    reportApi.mostBorrowed().then(setTrending).catch(() => {});
    fetchGlobalStats();
  }, []);

  useEffect(() => {
    fetchBooks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filters.category, filters.availability, sortBy, sortDir, page]);

  // Refresh rail stats whenever catalog changes
  useEffect(() => {
    fetchGlobalStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formOpen, deleteTarget]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filters.category, filters.availability, sortBy, sortDir]);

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
      await fetchBooks();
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
      await fetchBooks();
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

  return (
    <div className="page-container">
      {/* Page header */}
      <div className="d-flex align-items-start justify-content-between gap-3 mb-4 flex-wrap">
        <div>
          <h1 className="page-title">Books</h1>
          <p className="page-subtitle mb-0">
            Manage the catalog — add, edit, or deactivate titles.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <FiPlus size={16} className="me-1" /> Add Book
        </button>
      </div>

      {/* Trending — 4 full-width book cards */}
      <TrendingSection books={trending} onViewDetails={setDetailsBook} limit={4} />

      {/* 80/20 split below */}
      <div className="layout-80-20">
        {/* LEFT 80% */}
        <div>
          {/* Search + Filters */}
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

          {/* Grid / states */}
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
                    actions={
                      <>
                        <button
                          className="btn-ghost"
                          onClick={() => openEdit(b)}
                          title="Edit"
                        >
                          <FiEdit2 size={14} />
                        </button>
                        <button
                          className="btn-ghost text-danger"
                          onClick={() => setDeleteTarget(b)}
                          title="Delete"
                        >
                          <FiTrash2 size={14} />
                        </button>
                      </>
                    }
                  />
                ))}
              </div>
              <Pagination page={page} totalPages={totalPages} onChange={setPage} />
            </>
          )}
        </div>

        {/* RIGHT 20% — dark rail */}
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

          <h4 className="chart-title">Actions</h4>
          <button className="btn btn-primary w-100" onClick={openCreate}>
            <FiPlus size={14} className="me-1" /> Add New Book
          </button>
          <p className="text-muted-sm mt-3 mb-0" style={{ fontSize: 'var(--fs-xs)' }}>
            Use the edit icon on a card to modify. Use the trash icon to deactivate.
          </p>
        </aside>
      </div>

      {/* Details modal */}
      <BookDetails
        open={!!detailsBook}
        onClose={() => setDetailsBook(null)}
        book={detailsBook}
        actions={
          <>
            <button className="btn-ghost" onClick={() => setDetailsBook(null)}>
              Close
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
          </>
        }
      />

      {/* Create / Edit modal */}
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

      {/* Delete confirmation */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Deactivate book?"
        message={`"${deleteTarget?.title}" will be marked inactive. Borrow history is preserved and it will be hidden from the catalog.`}
        confirmLabel="Deactivate"
        loading={deleting}
      />
    </div>
  );
}
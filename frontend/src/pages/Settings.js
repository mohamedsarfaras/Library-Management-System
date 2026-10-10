import { useState } from 'react';
import {
  BookCard,
  BookDetails,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FilterBar,
  Loading,
  Modal,
  Pagination,
  SearchBar,
  StatCard,
} from '../components';
import { useNotifications } from '../context/NotificationContext';
import { mockBooks, mockCategories } from '../mock/books';
import { FiBook, FiUsers, FiAlertCircle } from 'react-icons/fi';

import { bookApi } from '../api';
bookApi.getAll({ page: 1, size: 3 }).then(console.log);

export default function Settings() {
  const { notify } = useNotifications();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ category: '', availability: '' });
  const [sortBy, setSortBy] = useState('title');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="page-container">
      <h1 className="page-title">Component Library Preview</h1>
      <p className="page-subtitle">
        Phase 4 showcase — will be replaced by real Settings in Phase 8.
      </p>

      {/* Stat cards */}
      <div className="preview-grid-4 mb-5">
        <StatCard label="Total Books" value="248" icon={FiBook} tone="primary" hint="+12 this month" />
        <StatCard label="Members" value="142" icon={FiUsers} tone="accent" />
        <StatCard label="Overdue" value="9" icon={FiAlertCircle} tone="danger" />
        <StatCard label="Fines (₹)" value="4,250" tone="warning" />
      </div>

      {/* Search + filters */}
      <div className="mb-4">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search books..."
        />
      </div>

      <div className="mb-4">
        <FilterBar
          filters={[
            { key: 'category', label: 'Category', options: mockCategories },
            { key: 'availability', label: 'Availability', options: ['Available', 'Out of stock'] },
          ]}
          values={filters}
          onChange={(k, v) => setFilters((p) => ({ ...p, [k]: v }))}
          sortOptions={[
            { value: 'title', label: 'Title' },
            { value: 'author', label: 'Author' },
            { value: 'price', label: 'Price' },
          ]}
          sortValue={sortBy}
          sortDir={sortDir}
          onSortChange={setSortBy}
          onSortDirChange={setSortDir}
        />
      </div>

      {/* Book grid */}
      <div className="preview-grid-books mb-5">
        {mockBooks.slice(0, 4).map((b) => (
          <BookCard
            key={b.id}
            book={b}
            onViewDetails={setSelected}
            actions={
              <>
                <button
                  className="btn-accent"
                  onClick={() => notify(`Borrowed ${b.title}`, 'success')}
                >
                  Borrow
                </button>
                <button
                  className="btn-ghost"
                  onClick={() => notify(`Added ${b.title} to wishlist`, 'info')}
                >
                  Wishlist
                </button>
              </>
            }
          />
        ))}
      </div>

      {/* Pagination */}
      <Pagination page={page} totalPages={8} onChange={setPage} />

      {/* Loading + Empty + Error previews */}
      <div className="divider" />
      <h3>States</h3>
      <div className="preview-grid-3 mb-5">
        <div className="card-base">
          <Loading label="Fetching books..." />
        </div>
        <div className="card-base">
          <EmptyState
            title="No books found"
            message="Try changing the filters."
            action={<button className="btn btn-primary">Reset</button>}
          />
        </div>
        <div className="card-base">
          <ErrorState onRetry={() => notify('Retrying...', 'info')} />
        </div>
      </div>

      {/* Modal / Confirm triggers */}
      <div className="d-flex gap-2 mb-5">
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          Open Modal
        </button>
        <button className="btn btn-danger" onClick={() => setConfirmOpen(true)}>
          Delete (confirm)
        </button>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Sample modal"
        footer={
          <>
            <button className="btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={() => { setModalOpen(false); notify('Saved', 'success'); }}>
              Save
            </button>
          </>
        }
      >
        <p>This is a reusable modal. ESC or backdrop closes it.</p>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => { setConfirmOpen(false); notify('Deleted', 'success'); }}
        title="Delete book?"
        message="This will soft-delete the book. Borrow history is preserved."
        confirmLabel="Delete"
      />

      {/* Book details */}
      <BookDetails
        open={!!selected}
        onClose={() => setSelected(null)}
        book={selected}
        actions={
          <>
            <button className="btn-ghost" onClick={() => setSelected(null)}>Close</button>
            <button className="btn-accent" onClick={() => { notify('Borrowed', 'success'); setSelected(null); }}>
              Borrow
            </button>
          </>
        }
      />
    </div>
  );
}
import { useEffect, useMemo, useState } from 'react';
import {
  FiDollarSign,
  FiClock,
  FiCheckCircle,
  FiSlash,
  FiAlertCircle,
  FiEye,
  FiCornerUpLeft,
  FiEdit3,
} from 'react-icons/fi';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  ChartCard,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FineDetailsModal,
  ListCard,
  Loading,
  Pagination,
  RankedListItem,
  SearchBar,
  StatCard,
} from '../../components';
import { borrowApi, fineApi, reportApi } from '../../api';
import { useNotifications } from '../../context/NotificationContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

const STATUS_FILTERS = [
  { value: '', label: 'All', cls: '' },
  { value: 'Borrowed', label: 'Borrowed', cls: 'badge-info' },
  { value: 'Overdue', label: 'Overdue', cls: 'badge-danger' },
  { value: 'Returned', label: 'Returned', cls: 'badge-success' },
  { value: 'Fine Paid', label: 'Fine Paid', cls: 'badge-muted' },
  { value: 'Fine Waived', label: 'Fine Waived', cls: 'badge-muted' },
];

const SORT_OPTIONS = [
  { value: 'id', label: 'ID' },
  { value: 'member', label: 'Member' },
  { value: 'book', label: 'Book' },
];

const BORROW_PAGE_SIZE = 8;
const FINE_PAGE_SIZE = 6;

const OVERDUE_COLORS = ['#ef4444', '#f59e0b', '#0d9488'];

// Compute display status for a borrow row
const computeRowStatus = (borrow, fine) => {
  // Resolved fines take priority — this is what the user "did" with the row
  if (fine && fine.status === 'PAID') return 'Fine Paid';
  if (fine && fine.status === 'WAIVED') return 'Fine Waived';

  // Simple return (no fine involved)
  if (borrow.status === 'RETURNED') return 'Returned';

  // Still out
  const overdue = new Date(borrow.dueDate) < new Date();
  return overdue ? 'Overdue' : 'Borrowed';
};

const STATUS_BADGE_CLASS = {
  Borrowed: 'badge-info',
  Overdue: 'badge-danger',
  Returned: 'badge-success',
  'Fine Paid': 'badge-muted',
  'Fine Waived': 'badge-muted',
};

export default function AdminFinesReports() {
  const { notify } = useNotifications();

  // ---- Data ----
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [borrows, setBorrows] = useState([]);
  const [fines, setFines] = useState([]);
  const [fineStats, setFineStats] = useState(null);
  const [mostBorrowed, setMostBorrowed] = useState([]);
  const [activeMembers, setActiveMembers] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [overdueStats, setOverdueStats] = useState(null);

  // ---- Filters / pagination ----
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('id');
  const [borrowPage, setBorrowPage] = useState(1);
  const [finePage, setFinePage] = useState(1);

  // ---- Modals ----
  const [modalFine, setModalFine] = useState(null); // fine being viewed/acted on
  const [acting, setActing] = useState(false);
  const [pendingReturn, setPendingReturn] = useState(null); // borrow awaiting overdue-return action
  const [resolving, setResolving] = useState(false);
  const [waiveTarget, setWaiveTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [b, f, fs, mb, am, mo, os] = await Promise.all([
        borrowApi.all(),
        fineApi.all(),
        reportApi.fines(),
        reportApi.mostBorrowed(),
        reportApi.activeMembers(),
        reportApi.monthlyBorrowing(),
        reportApi.overdueStats(),
      ]);
      setBorrows(b);
      setFines(f);
      setFineStats(fs);
      setMostBorrowed(mb);
      setActiveMembers(am);
      setMonthly(mo);
      setOverdueStats(os);
    } catch (e) {
      setError(e.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const fineByBorrow = useMemo(() => {
    const m = new Map();
    fines.forEach((f) => m.set(f.borrowId, f));
    return m;
  }, [fines]);

  // Rows enriched with computed status
  const enrichedBorrows = useMemo(() => {
    return borrows.map((b) => {
      const fine = fineByBorrow.get(b.id);
      const status = computeRowStatus(b, fine);
      return { ...b, fine, computedStatus: status };
    });
  }, [borrows, fineByBorrow]);

  // Filter + sort
  const filteredBorrows = useMemo(() => {
    let list = [...enrichedBorrows];

    if (statusFilter) {
      list = list.filter((b) => b.computedStatus === statusFilter);
    }
    if (search.trim()) {
      const s = search.toLowerCase();
      list = list.filter(
        (b) =>
          (b.book?.title || '').toLowerCase().includes(s) ||
          (b.user?.name || '').toLowerCase().includes(s) ||
          (b.user?.email || '').toLowerCase().includes(s)
      );
    }

    list.sort((a, b) => {
      if (sortBy === 'id') return a.id - b.id;
      if (sortBy === 'member') {
        return (a.user?.name || '').localeCompare(b.user?.name || '');
      }
      if (sortBy === 'book') {
        return (a.book?.title || '').localeCompare(b.book?.title || '');
      }
      return 0;
    });

    return list;
  }, [enrichedBorrows, statusFilter, search, sortBy]);

  const borrowTotalPages = Math.max(1, Math.ceil(filteredBorrows.length / BORROW_PAGE_SIZE));
  const borrowSlice = filteredBorrows.slice(
    (borrowPage - 1) * BORROW_PAGE_SIZE,
    borrowPage * BORROW_PAGE_SIZE
  );

  const fineTotalPages = Math.max(1, Math.ceil(fines.length / FINE_PAGE_SIZE));
  const fineSlice = fines.slice(
    (finePage - 1) * FINE_PAGE_SIZE,
    finePage * FINE_PAGE_SIZE
  );

  useEffect(() => {
    setBorrowPage(1);
  }, [search, statusFilter, sortBy]);

  // ---- Action handlers ----

  const handleReturnSimple = async (borrow) => {
    setResolving(true);
    try {
      const updated = await borrowApi.return(borrow.id);
      // Optimistic-ish: patch the row in local state
      setBorrows((prev) =>
        prev.map((b) => (b.id === updated.id ? { ...b, ...updated } : b))
      );
      notify(`"${borrow.book?.title}" marked as returned`, 'success');
    } catch (e) {
      notify(e.message || 'Return failed', 'error');
    } finally {
      setResolving(false);
    }
  };

  // Overdue row → open fine modal (creating one on the fly if missing)
  const handleReturnOverdue = async (borrow) => {
    setResolving(true);
    try {
      let fine = borrow.fine;
      if (!fine) {
        fine = await fineApi.issueForBorrow(borrow.id);
        // Patch fines list with the new fine
        setFines((prev) => [fine, ...prev]);
        notify(`Fine issued for "${borrow.book?.title}"`, 'info');
      }
      setPendingReturn(borrow);
      setModalFine(fine);
    } catch (e) {
      notify(e.message || 'Could not open fine', 'error');
    } finally {
      setResolving(false);
    }
  };

  const handleReturnClick = (borrow) => {
    if (borrow.computedStatus === 'Overdue') {
      handleReturnOverdue(borrow);
    } else if (borrow.computedStatus === 'Borrowed') {
      handleReturnSimple(borrow);
    }
  };

  // Pay fine, then auto-return the book if this came from a return flow
  const handlePay = async (fine) => {
    setActing(true);
    try {
      const paidFine = await fineApi.pay(fine.id);
      // Patch fines list
      setFines((prev) =>
        prev.map((f) => (f.id === paidFine.id ? { ...f, ...paidFine } : f))
      );

      if (pendingReturn) {
        const returned = await borrowApi.return(pendingReturn.id);
        setBorrows((prev) =>
          prev.map((b) => (b.id === returned.id ? { ...b, ...returned } : b))
        );
        notify(`"${pendingReturn.book?.title}" returned & fine paid`, 'success');
        setPendingReturn(null);
      } else {
        notify(`Fine of ${formatCurrency(fine.amount)} marked paid`, 'success');
      }
      setModalFine(null);
    } catch (e) {
      notify(e.message || 'Payment failed', 'error');
    } finally {
      setActing(false);
    }
  };

  const handleWaiveConfirm = async () => {
    if (!waiveTarget) return;
    setActing(true);
    try {
      const waivedFine = await fineApi.waive(waiveTarget.id);
      setFines((prev) =>
        prev.map((f) => (f.id === waivedFine.id ? { ...f, ...waivedFine } : f))
      );

      if (pendingReturn) {
        const returned = await borrowApi.return(pendingReturn.id);
        setBorrows((prev) =>
          prev.map((b) => (b.id === returned.id ? { ...b, ...returned } : b))
        );
        notify(`"${pendingReturn.book?.title}" returned & fine waived`, 'success');
        setPendingReturn(null);
      } else {
        notify(`Fine waived for ${waiveTarget.user?.name}`, 'success');
      }
      setWaiveTarget(null);
      setModalFine(null);
    } catch (e) {
      notify(e.message || 'Waive failed', 'error');
    } finally {
      setActing(false);
    }
  };

  // View Fine (already resolved row) — just open modal, no return logic
  const handleViewFine = (fine) => {
    setPendingReturn(null);
    setModalFine(fine);
  };

  if (loading) return <Loading label="Loading fines & reports..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const overdueChart = [
    { name: '< 3 days', value: overdueStats?.under3Days || 0 },
    { name: '3–7 days', value: overdueStats?.under7Days || 0 },
    { name: '> 7 days', value: overdueStats?.over7Days || 0 },
  ];

  return (
    <div className="page-container">
      <div className="mb-4">
        <h1 className="page-title">Fines &amp; Reports</h1>
        <p className="page-subtitle mb-0">
          Track circulation, resolve overdue books, and review library analytics.
        </p>
      </div>

      {/* Stat strip */}
      <div className="preview-grid-4 mb-5">
        <StatCard
          label="Total Collected"
          value={formatCurrency(fineStats?.totalCollected || 0)}
          icon={FiCheckCircle}
          tone="success"
        />
        <StatCard
          label="Pending"
          value={formatCurrency(fineStats?.pending || 0)}
          icon={FiClock}
          tone="warning"
        />
        <StatCard
          label="Waived"
          value={formatCurrency(fineStats?.waived || 0)}
          icon={FiSlash}
          tone="muted"
        />
        <StatCard
          label="Issued This Month"
          value={formatCurrency(fineStats?.issuedThisMonth || 0)}
          icon={FiDollarSign}
          tone="primary"
        />
      </div>

      {/* Search + Filter pills + Sort */}
      <div className="card-base mb-4">
        <div className="mb-3">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search by book, member, or email..."
          />
        </div>

        <div className="d-flex flex-wrap gap-3 align-items-center justify-content-between">
          <div className="pill-filter">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s.value}
                type="button"
                className={`pill ${
                  statusFilter === s.value ? 'pill-active' : ''
                }`}
                onClick={() => setStatusFilter(s.value)}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="d-flex align-items-center gap-2">
            <label className="filter-label mb-0">Sort by</label>
            <select
              className="form-select form-select-sm"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{ width: 140 }}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Active Circulation */}
      <h3 className="section-title mb-3">Active Circulation</h3>
      {borrowSlice.length === 0 ? (
        <EmptyState
          icon={FiAlertCircle}
          title="No borrow records match"
          message="Try changing the filter or search."
        />
      ) : (
        <>
          <div className="table-responsive">
            <table className="table-base">
              <thead>
                <tr>
                  <th style={{ width: 60 }}>ID</th>
                  <th>Book</th>
                  <th>Member</th>
                  <th style={{ width: 130 }}>Borrowed</th>
                  <th style={{ width: 130 }}>Due</th>
                  <th style={{ width: 130 }}>Status</th>
                  <th style={{ width: 160 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {borrowSlice.map((b) => {
                  const statusCls = STATUS_BADGE_CLASS[b.computedStatus] || 'badge-muted';
                  const canReturn =
                    b.computedStatus === 'Borrowed' ||
                    b.computedStatus === 'Overdue';
                  const hasResolvedFine =
                    b.computedStatus === 'Fine Paid' ||
                    b.computedStatus === 'Fine Waived';

                  return (
                    <tr key={b.id}>
                      <td className="text-muted-sm">#{b.id}</td>
                      <td>
                        <div className="cell-name">{b.book?.title || '—'}</div>
                        <div className="cell-sub">{b.book?.author}</div>
                      </td>
                      <td>
                        <div className="cell-name">{b.user?.name || '—'}</div>
                        <div className="cell-sub">{b.user?.email}</div>
                      </td>
                      <td className="text-muted-sm">{formatDate(b.borrowDate)}</td>
                      <td className="text-muted-sm">{formatDate(b.dueDate)}</td>
                      <td>
                        <span className={`badge-status ${statusCls}`}>
                          {b.computedStatus}
                        </span>
                      </td>
                      <td>
                        {canReturn && (
                          <button
                            className={`btn-ghost d-inline-flex align-items-center gap-1 ${
                              b.computedStatus === 'Overdue' ? 'text-danger' : 'text-success'
                            }`}
                            onClick={() => handleReturnClick(b)}
                            disabled={resolving}
                          >
                            <FiCornerUpLeft size={14} /> Return
                          </button>
                        )}
                        {hasResolvedFine && (
                          <button
                            className="btn-ghost d-inline-flex align-items-center gap-1"
                            onClick={() => handleViewFine(b.fine)}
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
          <Pagination page={borrowPage} totalPages={borrowTotalPages} onChange={setBorrowPage} />
        </>
      )}

      {/* Fine History */}
      <div className="section-head mt-5">
        <h3 className="section-title">Fine History</h3>
        <span className="section-sub">
          All fines ever issued · {fines.length} total
        </span>
      </div>

      {fines.length === 0 ? (
        <EmptyState
          title="No fines issued yet"
          message="Overdue books with issued fines will appear here."
        />
      ) : (
        <>
          <div className="table-responsive">
            <table className="table-base">
              <thead>
                <tr>
                  <th style={{ width: 60 }}>ID</th>
                  <th>Book</th>
                  <th>Member</th>
                  <th style={{ width: 110 }}>Amount</th>
                  <th style={{ width: 140 }}>Status</th>
                  <th style={{ width: 130 }}>Issued</th>
                  <th style={{ width: 130 }}>Paid</th>
                  <th style={{ width: 90 }}></th>
                </tr>
              </thead>
              <tbody>
                {fineSlice.map((f) => {
                  const cls =
                    f.status === 'PAID'
                      ? 'badge-muted'
                      : f.status === 'WAIVED'
                      ? 'badge-muted'
                      : 'badge-warning';
                  return (
                    <tr key={f.id}>
                      <td className="text-muted-sm">#{f.id}</td>
                      <td className="cell-name">{f.book?.title || '—'}</td>
                      <td>
                        <div className="cell-name">{f.user?.name || '—'}</div>
                        <div className="cell-sub">{f.user?.email}</div>
                      </td>
                      <td className="fw-semibold">{formatCurrency(f.amount)}</td>
                      <td>
                        <div className="d-flex flex-column gap-1">
                          <span className={`badge-status ${cls}`}>{f.status}</span>
                          {f.waiveRequested && f.status === 'PENDING' && (
                            <span
                              className="badge-status badge-info"
                              style={{ fontSize: '9px', padding: '1px 6px' }}
                            >
                              <FiEdit3 size={9} /> Waive requested
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="text-muted-sm">{formatDate(f.issuedDate)}</td>
                      <td className="text-muted-sm">
                        {f.paidDate ? formatDate(f.paidDate) : '—'}
                      </td>
                      <td>
                        <button className="btn-ghost" onClick={() => handleViewFine(f)}>
                          <FiEye size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={finePage} totalPages={fineTotalPages} onChange={setFinePage} />
        </>
      )}

      {/* Reports */}
      <div className="section-head mt-5">
        <h3 className="section-title">Reports</h3>
        <span className="section-sub">Library analytics at a glance</span>
      </div>

      <div className="dashboard-grid-2 mb-4">
        <ListCard title="Most Borrowed" subtitle="Top titles">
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

        <ListCard title="Most Active Members" subtitle="Highest borrow counts">
          {activeMembers.slice(0, 5).map((m, i) => (
            <RankedListItem
              key={m.userId}
              rank={i + 1}
              title={m.name}
              value={m.borrowCount}
              valueLabel="borrows"
            />
          ))}
        </ListCard>

        <ChartCard title="Monthly Borrowing" subtitle="Last 6 months" height={260}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
              <XAxis dataKey="month" stroke="var(--color-text-muted)" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--color-text-muted)" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 12 }} cursor={{ fill: 'var(--color-surface-2)' }} />
              <Bar dataKey="count" fill="var(--color-accent)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Overdue Breakdown" subtitle={`${overdueStats?.total || 0} books overdue`} height={260}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={overdueChart}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={3}
              >
                {overdueChart.map((_, i) => (
                  <Cell key={i} fill={OVERDUE_COLORS[i % OVERDUE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Fine modal */}
      <FineDetailsModal
        open={!!modalFine}
        onClose={() => {
          setModalFine(null);
          setPendingReturn(null);
        }}
        fine={modalFine}
        isAdmin
        acting={acting}
        onPay={handlePay}
        onWaive={(f) => setWaiveTarget(f)}
      />

      {/* Waive confirm */}
      <ConfirmDialog
        open={!!waiveTarget}
        onClose={() => setWaiveTarget(null)}
        onConfirm={handleWaiveConfirm}
        title="Waive this fine?"
        message={`Waive ${formatCurrency(waiveTarget?.amount || 0)} for ${
          waiveTarget?.user?.name || 'this member'
        }? This cannot be undone.`}
        confirmLabel="Waive fine"
        tone="danger"
        loading={acting}
      />
    </div>
  );
}
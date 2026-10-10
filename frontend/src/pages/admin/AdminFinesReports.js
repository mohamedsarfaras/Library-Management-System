import { useEffect, useMemo, useState } from 'react';
import {
  FiDollarSign,
  FiClock,
  FiCheckCircle,
  FiSlash,
  FiAlertCircle,
  FiEye,
  FiPlus,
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
  FilterBar,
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
import {
  calculateFine,
  formatCurrency,
  formatDate,
  isOverdue,
} from '../../utils/formatters';

const BORROW_PAGE_SIZE = 8;
const FINE_PAGE_SIZE = 6;

const OVERDUE_COLORS = ['#ef4444', '#f59e0b', '#0d9488'];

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
  const [borrowPage, setBorrowPage] = useState(1);
  const [finePage, setFinePage] = useState(1);

  // ---- Modals ----
  const [viewFine, setViewFine] = useState(null);
  const [issueTarget, setIssueTarget] = useState(null); // borrow
  const [issuing, setIssuing] = useState(false);
  const [acting, setActing] = useState(false);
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

  // Map borrowId -> fine for quick lookup
  const fineByBorrow = useMemo(() => {
    const map = new Map();
    fines.forEach((f) => map.set(f.borrowId, f));
    return map;
  }, [fines]);

  // Filter + sort borrows: latest due dates first
  const filteredBorrows = useMemo(() => {
    let list = [...borrows];
    if (statusFilter === 'Overdue') list = list.filter((b) => isOverdue(b.dueDate) && b.status === 'BORROWED');
    if (statusFilter === 'Borrowed') list = list.filter((b) => b.status === 'BORROWED' && !isOverdue(b.dueDate));
    if (statusFilter === 'Returned') list = list.filter((b) => b.status === 'RETURNED');

    if (search.trim()) {
      const s = search.toLowerCase();
      list = list.filter(
        (b) =>
          (b.book?.title || '').toLowerCase().includes(s) ||
          (b.user?.name || '').toLowerCase().includes(s) ||
          (b.user?.email || '').toLowerCase().includes(s)
      );
    }
    list.sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate));
    return list;
  }, [borrows, statusFilter, search]);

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

  // Reset pages when filters change
  useEffect(() => {
    setBorrowPage(1);
  }, [search, statusFilter]);

  // ---- Actions ----
  const openIssue = (borrow) => setIssueTarget(borrow);

  const confirmIssue = async () => {
    if (!issueTarget) return;
    setIssuing(true);
    try {
      await fineApi.issueForBorrow(issueTarget.id);
      notify(`Fine issued for "${issueTarget.book?.title}"`, 'success');
      setIssueTarget(null);
      await load();
    } catch (e) {
      notify(e.message || 'Failed to issue fine', 'error');
    } finally {
      setIssuing(false);
    }
  };

  const handlePay = async (fine) => {
    setActing(true);
    try {
      await fineApi.pay(fine.id);
      notify(`Fine of ${formatCurrency(fine.amount)} marked paid`, 'success');
      setViewFine(null);
      await load();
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
      await fineApi.waive(waiveTarget.id);
      notify(`Fine waived for ${waiveTarget.user?.name}`, 'success');
      setWaiveTarget(null);
      setViewFine(null);
      await load();
    } catch (e) {
      notify(e.message || 'Waive failed', 'error');
    } finally {
      setActing(false);
    }
  };

  if (loading) return <Loading label="Loading fines & reports..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  // Chart data
  const overdueChart = [
    { name: '< 3 days', value: overdueStats?.under3Days || 0 },
    { name: '3–7 days', value: overdueStats?.under7Days || 0 },
    { name: '> 7 days', value: overdueStats?.over7Days || 0 },
  ];

  const issuePreview = issueTarget ? calculateFine(issueTarget.dueDate) : null;

  return (
    <div className="page-container">
      {/* Header */}
      <div className="mb-4">
        <h1 className="page-title">Fines &amp; Reports</h1>
        <p className="page-subtitle mb-0">
          Track circulation, issue fines for overdue books, and review library analytics.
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

      {/* Search + filters */}
      <div className="card-base mb-4">
        <div className="mb-3">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search by book, member, or email..."
          />
        </div>
        <FilterBar
          filters={[
            {
              key: 'status',
              label: 'Status',
              options: ['Overdue', 'Borrowed', 'Returned'],
            },
          ]}
          values={{ status: statusFilter }}
          onChange={(k, v) => setStatusFilter(v)}
        />
      </div>

      {/* Main borrow table */}
      <h3 className="section-title mb-3">Active Circulation</h3>
      {borrowSlice.length === 0 ? (
        <EmptyState
          icon={FiAlertCircle}
          title="No borrow records match"
          message="Try changing the search or filter."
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
                  const overdue = isOverdue(b.dueDate) && b.status === 'BORROWED';
                  const fine = fineByBorrow.get(b.id);
                  const rowCls = overdue ? 'row-overdue' : '';
                  return (
                    <tr key={b.id} className={rowCls}>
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
                      <td className={overdue ? 'text-danger fw-semibold' : 'text-muted-sm'}>
                        {formatDate(b.dueDate)}
                        {overdue && (
                          <div className="cell-sub text-danger">
                            {calculateFine(b.dueDate).days}d overdue
                          </div>
                        )}
                      </td>
                      <td>
                        <span
                          className={`badge-status ${
                            b.status === 'RETURNED'
                              ? 'badge-muted'
                              : overdue
                              ? 'badge-danger'
                              : 'badge-info'
                          }`}
                        >
                          {b.status === 'RETURNED'
                            ? 'Returned'
                            : overdue
                            ? 'Overdue'
                            : 'Borrowed'}
                        </span>
                      </td>
                      <td>
                        {fine ? (
                          <button
                            className="btn-ghost d-inline-flex align-items-center gap-1"
                            onClick={() => setViewFine(fine)}
                          >
                            <FiEye size={14} /> View fine
                          </button>
                        ) : overdue ? (
                          <button
                            className="btn-ghost text-danger d-inline-flex align-items-center gap-1"
                            onClick={() => openIssue(b)}
                          >
                            <FiPlus size={14} /> Issue fine
                          </button>
                        ) : (
                          <span className="text-muted-sm">—</span>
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

      {/* Reports section */}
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

      {/* Fine history */}
      <div className="section-head mt-5">
        <h3 className="section-title">Fine History</h3>
        <span className="section-sub">All fines ever issued · {fines.length} total</span>
      </div>

      {fines.length === 0 ? (
        <EmptyState title="No fines issued yet" message="Overdue books with issued fines will appear here." />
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
                  <th style={{ width: 120 }}>Status</th>
                  <th style={{ width: 130 }}>Issued</th>
                  <th style={{ width: 130 }}>Paid</th>
                  <th style={{ width: 90 }}></th>
                </tr>
              </thead>
              <tbody>
                {fineSlice.map((f) => {
                  const cls =
                    f.status === 'PAID'
                      ? 'badge-success'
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
                        <span className={`badge-status ${cls}`}>{f.status}</span>
                      </td>
                      <td className="text-muted-sm">{formatDate(f.issuedDate)}</td>
                      <td className="text-muted-sm">
                        {f.paidDate ? formatDate(f.paidDate) : '—'}
                      </td>
                      <td>
                        <button className="btn-ghost" onClick={() => setViewFine(f)}>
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

      {/* View fine modal */}
      <FineDetailsModal
        open={!!viewFine}
        onClose={() => setViewFine(null)}
        fine={viewFine}
        isAdmin
        acting={acting}
        onPay={handlePay}
        onWaive={(f) => setWaiveTarget(f)}
      />

      {/* Issue fine confirm */}
      <ConfirmDialog
        open={!!issueTarget}
        onClose={() => setIssueTarget(null)}
        onConfirm={confirmIssue}
        title="Issue overdue fine?"
        message={
          issueTarget
            ? `Issue a fine of ${formatCurrency(issuePreview?.amount || 0)} for "${issueTarget.book?.title}" (${issuePreview?.days} days overdue${
                issuePreview?.capped ? ', capped at ₹500' : ''
              })?`
            : ''
        }
        confirmLabel="Issue fine"
        tone="danger"
        loading={issuing}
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
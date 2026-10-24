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
import { borrowApi, fineApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

const FINE_COLORS = ['#16a34a', '#d97706', '#94a3b8'];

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
  { value: 'book', label: 'Book' },
];

const BORROW_PAGE_SIZE = 8;

const computeRowStatus = (borrow, fine) => {
  if (fine && fine.status === 'PAID') return 'Fine Paid';
  if (fine && fine.status === 'WAIVED') return 'Fine Waived';
  if (borrow.status === 'RETURNED') return 'Returned';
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

export default function UserFinesReports() {
  const { user } = useAuth();
  const { notify } = useNotifications();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [borrows, setBorrows] = useState([]);
  const [fines, setFines] = useState([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('id');
  const [borrowPage, setBorrowPage] = useState(1);

  const [modalFine, setModalFine] = useState(null);
  const [acting, setActing] = useState(false);
  const [pendingReturn, setPendingReturn] = useState(null);

  const load = async () => {
    if (!user?.id) return;
    setLoading(true);
    setError('');
    try {
      const [b, f] = await Promise.all([
        borrowApi.my(user.id),
        fineApi.my(user.id),
      ]);
      setBorrows(b);
      setFines(f);
    } catch (e) {
      setError(e.message || 'Failed to load your fines');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    window.addEventListener('focus', load);
    return () => window.removeEventListener('focus', load);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const fineByBorrow = useMemo(() => {
    const m = new Map();
    fines.forEach((f) => m.set(f.borrowId, f));
    return m;
  }, [fines]);

  const enrichedBorrows = useMemo(() => {
    return borrows.map((b) => {
      const fine = fineByBorrow.get(b.id);
      return { ...b, fine, computedStatus: computeRowStatus(b, fine) };
    });
  }, [borrows, fineByBorrow]);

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
          (b.book?.author || '').toLowerCase().includes(s)
      );
    }
    list.sort((a, b) => {
      if (sortBy === 'id') return b.id - a.id;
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

  useEffect(() => {
    setBorrowPage(1);
  }, [search, statusFilter, sortBy]);

  const fineStats = useMemo(() => {
    const pending = fines.filter((f) => f.status === 'PENDING');
    const paid = fines.filter((f) => f.status === 'PAID');
    const waived = fines.filter((f) => f.status === 'WAIVED');
    return {
      outstanding: pending.reduce((s, f) => s + f.amount, 0),
      paid: paid.reduce((s, f) => s + f.amount, 0),
      waived: waived.reduce((s, f) => s + f.amount, 0),
      totalCount: fines.length,
    };
  }, [fines]);

  const monthlyBorrowing = useMemo(() => {
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const today = new Date();
    const last6Months = [];

    // Generate the last 6 months dynamically
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      last6Months.push({
        label: monthNames[d.getMonth()],
        monthIndex: d.getMonth(),
        year: d.getFullYear(),
        count: 0
      });
    }

    // Count borrows for those months
    borrows.forEach((b) => {
      const d = new Date(b.borrowDate);
      const bMonth = d.getMonth();
      const bYear = d.getFullYear();
      
      const slot = last6Months.find(m => m.monthIndex === bMonth && m.year === bYear);
      if (slot) slot.count += 1;
    });

    return last6Months.map(m => ({ month: m.label, count: m.count }));
  }, [borrows]);

  const fineOverview = useMemo(() => {
    const paid = fines.filter((f) => f.status === 'PAID').length;
    const pending = fines.filter((f) => f.status === 'PENDING').length;
    const waived = fines.filter((f) => f.status === 'WAIVED').length;
    return [
      { name: 'Paid', value: paid },
      { name: 'Pending', value: pending },
      { name: 'Waived', value: waived },
    ].filter((x) => x.value > 0);
  }, [fines]);

  const topCategories = useMemo(() => {
    const counts = {};
    borrows.forEach((b) => {
      // Fallback to flat bookCategory if nested book.category is missing
      const c = b.book?.category || b.bookCategory;
      if (c) counts[c] = (counts[c] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([category, count]) => ({ category, count }));
  }, [borrows]);

  const topAuthors = useMemo(() => {
    const counts = {};
    borrows.forEach((b) => {
      const a = b.book?.author || b.bookAuthor;
      if (a) counts[a] = (counts[a] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([author, count]) => ({ author, count }));
  }, [borrows]);

  const handleReturnOverdue = async (borrow) => {
    setActing(true);
    try {
      const refreshedFines = await fineApi.my(user.id);
      setFines(refreshedFines);

      const newFine = refreshedFines.find((f) => f.borrowId === borrow.id);
      if (newFine) {
        setPendingReturn(borrow);
        setModalFine(newFine);
      } else {
        notify(`No fine found`, 'info');
      }
    } catch (e) {
      notify(e.message || 'Could not open fine', 'error');
    } finally {
      setActing(false);
    }
  };

  const handleReturnSimple = async (borrow) => {
    setActing(true);
    try {
      await borrowApi.return(borrow.id);
      notify(`"${borrow.book?.title}" returned`, 'success');
      await load();
    } catch (e) {
      notify(e.message || 'Return failed', 'error');
    } finally {
      setActing(false);
    }
  };

  const handleReturnClick = (borrow) => {
    if (borrow.computedStatus === 'Overdue') handleReturnOverdue(borrow);
    else if (borrow.computedStatus === 'Borrowed') handleReturnSimple(borrow);
  };

  const handlePay = async (fine) => {
    setActing(true);
    try {
      const paidFine = await fineApi.pay(fine.id);
      setFines((prev) =>
        prev.map((f) => (f.id === paidFine.id ? { ...f, ...paidFine } : f))
      );
      
      let borrowToReturn = pendingReturn;
      if (!borrowToReturn) {
        // Find ANY borrow that is not yet returned (BORROWED or OVERDUE)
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
      
      // Save to localStorage so we know it was requested
      const requested = JSON.parse(localStorage.getItem('requested_waives') || '[]');
      if (!requested.includes(fine.id)) {
        requested.push(fine.id);
        localStorage.setItem('requested_waives', JSON.stringify(requested));
      }
      
      notify('Waive request sent to admin', 'info');
      setModalFine(null);
    } catch (e) {
      notify(e.message || 'Request failed', 'error');
    } finally {
      setActing(false);
    }
  };

  const handleViewFine = (fine) => {
    setPendingReturn(null);
    setModalFine(fine);
  };

  if (loading) return <Loading label="Loading your fines..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="page-container">
      <div className="mb-4">
        <h1 className="page-title">Fines &amp; Reports</h1>
        <p className="page-subtitle mb-0">
          Track your borrowing, manage fines, and review your reading stats.
        </p>
      </div>

      <div className="preview-grid-4col mb-5">
        <StatCard label="Outstanding" value={formatCurrency(fineStats.outstanding)} icon={FiClock} tone="warning" />
        <StatCard label="Paid" value={formatCurrency(fineStats.paid)} icon={FiCheckCircle} tone="success" />
        <StatCard label="Waived" value={formatCurrency(fineStats.waived)} icon={FiSlash} tone="muted" />
        <StatCard label="Total Fines" value={fineStats.totalCount} icon={FiDollarSign} tone="primary" />
      </div>

      <div className="card-base mb-4">
        <div className="mb-3">
          <SearchBar value={search} onChange={setSearch} placeholder="Search by book or author..." />
        </div>
        <div className="d-flex flex-wrap gap-3 align-items-center justify-content-between">
          <div className="pill-filter">
            {STATUS_FILTERS.map((s) => (
              <button key={s.value} type="button" className={`pill ${statusFilter === s.value ? 'pill-active' : ''}`} onClick={() => setStatusFilter(s.value)}>
                {s.label}
              </button>
            ))}
          </div>
          <div className="d-flex align-items-center gap-2">
            <label className="filter-label mb-0">Sort by</label>
            <select className="form-select form-select-sm" value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ width: 140 }}>
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <h3 className="section-title mb-3">Active Circulation</h3>
      {borrowSlice.length === 0 ? (
        <EmptyState icon={FiAlertCircle} title="No borrow records match" message="Try changing the filter or search." />
      ) : (
        <>
          <div className="table-responsive">
            <table className="table-base">
              <thead>
                <tr>
                  <th style={{ width: 60 }}>ID</th>
                  <th>Book</th>
                  <th style={{ width: 130 }}>Borrowed</th>
                  <th style={{ width: 130 }}>Due</th>
                  <th style={{ width: 130 }}>Status</th>
                  <th style={{ width: 160 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {borrowSlice.map((b) => {
                  const cls = STATUS_BADGE_CLASS[b.computedStatus] || 'badge-muted';
                  const canReturn = b.computedStatus === 'Borrowed' || b.computedStatus === 'Overdue';
                  const hasResolvedFine = b.computedStatus === 'Fine Paid' || b.computedStatus === 'Fine Waived';
                  return (
                    <tr key={b.id}>
                      <td className="text-muted-sm">#{b.id}</td>
                      <td>
                        <div className="cell-name">{b.book?.title || '-'}</div>
                        <div className="cell-sub">{b.book?.author}</div>
                      </td>
                      <td className="text-muted-sm">{formatDate(b.borrowDate)}</td>
                      <td className="text-muted-sm">{formatDate(b.dueDate)}</td>
                      <td>
                        <span className={`badge-status ${cls}`}>{b.computedStatus}</span>
                      </td>
                      <td>
                        {canReturn && (
                          <button className={`btn-ghost d-inline-flex align-items-center gap-1 ${b.computedStatus === 'Overdue' ? 'text-danger' : 'text-success'}`} onClick={() => handleReturnClick(b)} disabled={acting}>
                            <FiCornerUpLeft size={14} /> Return
                          </button>
                        )}
                        {hasResolvedFine && (
                          <button className="btn-ghost d-inline-flex align-items-center gap-1" onClick={() => handleViewFine(b.fine)}>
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

      <div className="section-head mt-5">
        <h3 className="section-title">Fine History</h3>
        <span className="section-sub">All your fines - {fines.length} total</span>
      </div>

      {fines.length === 0 ? (
        <EmptyState title="No fines" message="You're all clear - no fines on record." />
      ) : (
        <div className="table-responsive">
          <table className="table-base">
            <thead>
              <tr>
                <th style={{ width: 60 }}>ID</th>
                <th>Book</th>
                <th style={{ width: 110 }}>Amount</th>
                <th style={{ width: 140 }}>Status</th>
                <th style={{ width: 130 }}>Issued</th>
                <th style={{ width: 130 }}>Paid</th>
                <th style={{ width: 90 }}></th>
              </tr>
            </thead>
            <tbody>
              {fines.map((f) => {
                const cls = f.status === 'PAID' ? 'badge-muted' : f.status === 'WAIVED' ? 'badge-muted' : 'badge-warning';
                return (
                  <tr key={f.id}>
                    <td className="text-muted-sm">#{f.id}</td>
                    <td className="cell-name">{f.book?.title || '-'}</td>
                    <td className="fw-semibold">{formatCurrency(f.amount)}</td>
                    <td>
                      <div className="d-flex flex-column gap-1">
                        <span className={`badge-status ${cls}`}>{f.status}</span>
                        {f.waiveRequested && f.status === 'PENDING' && (
                          <span className="badge-status badge-info" style={{ fontSize: '9px', padding: '1px 6px' }}>
                            <FiEdit3 size={9} /> Waive requested
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="text-muted-sm">{formatDate(f.issuedDate)}</td>
                    <td className="text-muted-sm">{f.paidDate ? formatDate(f.paidDate) : '-'}</td>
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
      )}

      <div className="section-head mt-5">
        <h3 className="section-title">Reports</h3>
        <span className="section-sub">Your reading analytics</span>
      </div>

      <div className="dashboard-grid-2 mb-4">
        <ChartCard title="Monthly Borrowing" subtitle="Your last months" height={260}>
          {monthlyBorrowing.length === 0 ? (
            <EmptyState title="No borrow data yet" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyBorrowing} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="month" stroke="var(--color-text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--color-text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 12 }} cursor={{ fill: 'var(--color-surface-2)' }} />
                <Bar dataKey="count" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Fine Overview" subtitle="Status distribution" height={260}>
          {fineOverview.length === 0 ? (
            <EmptyState title="No fines yet" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={fineOverview} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3}>
                  {fineOverview.map((_, i) => (
                    <Cell key={i} fill={FINE_COLORS[i % FINE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ListCard title="Top Categories" subtitle="Your most-borrowed genres">
          {topCategories.length === 0 ? (
            <EmptyState title="No category data yet" />
          ) : (
            topCategories.map((c, i) => (
              <RankedListItem key={c.category} rank={i + 1} title={c.category} value={c.count} valueLabel="borrows" />
            ))
          )}
        </ListCard>

        <ListCard title="Top Authors" subtitle="Writers you return to">
          {topAuthors.length === 0 ? (
            <EmptyState title="No author data yet" />
          ) : (
            topAuthors.map((a, i) => (
              <RankedListItem key={a.author} rank={i + 1} title={a.author} value={a.count} valueLabel="borrows" />
            ))
          )}
        </ListCard>
      </div>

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

      {/* Empty ConfirmDialog removed */}
    </div>
  );
}
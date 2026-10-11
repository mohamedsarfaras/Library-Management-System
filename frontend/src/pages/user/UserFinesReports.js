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
  RankedListItem,
  SearchBar,
  StatCard,
} from '../../components';
import { borrowApi, fineApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

const FINE_COLORS = ['#16a34a', '#d97706', '#94a3b8'];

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
  const [modalFine, setModalFine] = useState(null);
  const [acting, setActing] = useState(false);
  const [pendingReturn, setPendingReturn] = useState(null);
  const [waiveTarget, setWaiveTarget] = useState(null);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const fineByBorrow = useMemo(() => {
    const m = new Map();
    fines.forEach((f) => m.set(f.borrowId, f));
    return m;
  }, [fines]);

  const enrichedBorrows = useMemo(
    () =>
      borrows.map((b) => {
        const fine = fineByBorrow.get(b.id);
        return { ...b, fine, computedStatus: computeRowStatus(b, fine) };
      }),
    [borrows, fineByBorrow]
  );

  const filteredBorrows = useMemo(() => {
    let list = [...enrichedBorrows];
    if (search.trim()) {
      const s = search.toLowerCase();
      list = list.filter((b) =>
        (b.book?.title || '').toLowerCase().includes(s)
      );
    }
    list.sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate));
    return list;
  }, [enrichedBorrows, search]);

  // ---- Fine summary stats ----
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

  // ---- Reports data ----
  const monthlyBorrowing = useMemo(() => {
    const months = {};
    borrows.forEach((b) => {
      const d = new Date(b.borrowDate);
      const key = d.toLocaleString('en-IN', { month: 'short' });
      months[key] = (months[key] || 0) + 1;
    });
    // last 6 months in order
    const order = ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return order
      .filter((m) => months[m])
      .map((m) => ({ month: m, count: months[m] }));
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
      const c = b.book?.category;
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
      const a = b.book?.author;
      if (a) counts[a] = (counts[a] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([author, count]) => ({ author, count }));
  }, [borrows]);

  // ---- Handlers ----
  const handleReturnOverdue = async (borrow) => {
    setActing(true);
    try {
      let fine = borrow.fine;
      if (!fine) {
        fine = await fineApi.issueForBorrow(borrow.id);
        setFines((prev) => [fine, ...prev]);
        notify(`Fine issued for "${borrow.book?.title}"`, 'info');
      }
      setPendingReturn(borrow);
      setModalFine(fine);
    } catch (e) {
      notify(e.message || 'Could not open fine', 'error');
    } finally {
      setActing(false);
    }
  };

  const handleReturnSimple = async (borrow) => {
    setActing(true);
    try {
      const updated = await borrowApi.return(borrow.id);
      setBorrows((prev) =>
        prev.map((b) => (b.id === updated.id ? { ...b, ...updated } : b))
      );
      notify(`"${borrow.book?.title}" returned`, 'success');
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
      if (pendingReturn) {
        const returned = await borrowApi.return(pendingReturn.id);
        setBorrows((prev) =>
          prev.map((b) => (b.id === returned.id ? { ...b, ...returned } : b))
        );
        notify(`"${pendingReturn.book?.title}" returned & fine paid`, 'success');
        setPendingReturn(null);
      } else {
        notify(`Fine of ${formatCurrency(fine.amount)} paid`, 'success');
      }
      setModalFine(null);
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

      {/* 4 fine cards */}
      <div className="preview-grid-4col mb-5">
        <StatCard
          label="Outstanding"
          value={formatCurrency(fineStats.outstanding)}
          icon={FiClock}
          tone="warning"
        />
        <StatCard
          label="Paid"
          value={formatCurrency(fineStats.paid)}
          icon={FiCheckCircle}
          tone="success"
        />
        <StatCard
          label="Waived"
          value={formatCurrency(fineStats.waived)}
          icon={FiSlash}
          tone="muted"
        />
        <StatCard
          label="Total Fines"
          value={fineStats.totalCount}
          icon={FiDollarSign}
          tone="primary"
        />
      </div>

      {/* Active Circulation */}
      <div className="section-head">
        <h3 className="section-title">Active Circulation</h3>
        <span className="section-sub">Your borrow records</span>
      </div>

      <div className="card-base mb-4">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by book title..."
        />
      </div>

      {filteredBorrows.length === 0 ? (
        <EmptyState
          icon={FiAlertCircle}
          title="No borrow records"
          message="Borrow a book to see it here."
        />
      ) : (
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
              {filteredBorrows.map((b) => {
                const cls = STATUS_BADGE_CLASS[b.computedStatus] || 'badge-muted';
                const canReturn =
                  b.computedStatus === 'Borrowed' || b.computedStatus === 'Overdue';
                const hasResolvedFine =
                  b.computedStatus === 'Fine Paid' || b.computedStatus === 'Fine Waived';
                return (
                  <tr key={b.id}>
                    <td className="text-muted-sm">#{b.id}</td>
                    <td>
                      <div className="cell-name">{b.book?.title || '—'}</div>
                      <div className="cell-sub">{b.book?.author}</div>
                    </td>
                    <td className="text-muted-sm">{formatDate(b.borrowDate)}</td>
                    <td className="text-muted-sm">{formatDate(b.dueDate)}</td>
                    <td>
                      <span className={`badge-status ${cls}`}>{b.computedStatus}</span>
                    </td>
                    <td>
                      {canReturn && (
                        <button
                          className={`btn-ghost d-inline-flex align-items-center gap-1 ${
                            b.computedStatus === 'Overdue'
                              ? 'text-danger'
                              : 'text-success'
                          }`}
                          onClick={() => handleReturnClick(b)}
                          disabled={acting}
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
      )}

      {/* Fine History */}
      <div className="section-head mt-5">
        <h3 className="section-title">Fine History</h3>
        <span className="section-sub">All your fines · {fines.length} total</span>
      </div>

      {fines.length === 0 ? (
        <EmptyState
          title="No fines"
          message="You're all clear — no fines on record."
        />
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
      )}

      {/* Reports — row 1: Monthly + Fine Overview; row 2: Categories + Authors */}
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
              <BarChart
                data={monthlyBorrowing}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--color-border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="month"
                  stroke="var(--color-text-muted)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="var(--color-text-muted)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid var(--color-border)',
                    fontSize: 12,
                  }}
                  cursor={{ fill: 'var(--color-surface-2)' }}
                />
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
                <Pie
                  data={fineOverview}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                >
                  {fineOverview.map((_, i) => (
                    <Cell key={i} fill={FINE_COLORS[i % FINE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid var(--color-border)',
                    fontSize: 12,
                  }}
                />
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
              <RankedListItem
                key={c.category}
                rank={i + 1}
                title={c.category}
                value={c.count}
                valueLabel="borrows"
              />
            ))
          )}
        </ListCard>

        <ListCard title="Top Authors" subtitle="Writers you return to">
          {topAuthors.length === 0 ? (
            <EmptyState title="No author data yet" />
          ) : (
            topAuthors.map((a, i) => (
              <RankedListItem
                key={a.author}
                rank={i + 1}
                title={a.author}
                value={a.count}
                valueLabel="borrows"
              />
            ))
          )}
        </ListCard>
      </div>

      {/* Fine modal — user mode */}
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

      {/* Waive confirm not needed for user (request-only) */}
      <ConfirmDialog
        open={!!waiveTarget}
        onClose={() => setWaiveTarget(null)}
        onConfirm={() => {}}
        title=""
        message=""
      />
    </div>
  );
}
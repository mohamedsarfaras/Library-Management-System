import { useEffect, useState } from 'react';
import {
  FiBook,
  FiUsers,
  FiBookOpen,
  FiAlertCircle,
  FiDollarSign,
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
  StatCard,
  ChartCard,
  ListCard,
  RankedListItem,
  ActivityItem,
  Loading,
  ErrorState,
  EmptyState,
} from '../../components';
import { reportApi, borrowApi } from '../../api';
import { formatCurrency } from '../../utils/formatters';

const PIE_COLORS = ['#4f46e5', '#0d9488', '#f59e0b', '#ef4444', '#0284c7', '#8b5cf6'];

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [categories, setCategories] = useState([]);
  const [mostBorrowed, setMostBorrowed] = useState([]);
  const [activity, setActivity] = useState([]);
  const [overdueStats, setOverdueStats] = useState(null);
  const [fineStats, setFineStats] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [s, m, c, mb, all, os, fs] = await Promise.all([
        reportApi.dashboard(),
        reportApi.monthlyBorrowing(),
        reportApi.categories(),
        reportApi.mostBorrowed(),
        borrowApi.all(),
        reportApi.overdueStats(),
        reportApi.fines(),
      ]);
      setStats(s);
      setMonthly(m);
      setCategories(c);
      setMostBorrowed(mb);
      setActivity(all.slice(0, 6));
      setOverdueStats(os);
      setFineStats(fs);
    } catch (e) {
      setError(e.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <Loading label="Loading dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!stats) return null;

  return (
    <div className="page-container">
      <div className="mb-5">
        <h1 className="page-title">Admin Dashboard</h1>
        <p className="page-subtitle">
          Library overview — books, members, circulation, and fines at a glance.
        </p>
      </div>

      {/* Stat tiles */}
      <div className="dashboard-grid-5 mb-4">
        <StatCard label="Total Books" value={stats.totalBooks} icon={FiBook} tone="primary" />
        <StatCard label="Total Members" value={stats.totalMembers} icon={FiUsers} tone="accent" hint={`${stats.activeMembers} active`} />
        <StatCard label="Currently Borrowed" value={stats.currentlyBorrowed} icon={FiBookOpen} tone="info" />
        <StatCard label="Overdue" value={stats.overdue} icon={FiAlertCircle} tone="danger" />
        <StatCard label="Total Fines" value={formatCurrency(stats.totalFines)} icon={FiDollarSign} tone="warning" />
      </div>

      {/* Charts row */}
      <div className="dashboard-grid-2 mb-4">
        <ChartCard title="Monthly Borrowing" subtitle="Last 6 months" height={260}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
              <XAxis dataKey="month" stroke="var(--color-text-muted)" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--color-text-muted)" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 12 }}
                cursor={{ fill: 'var(--color-surface-2)' }}
              />
              <Bar dataKey="count" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Books by Category" subtitle="Distribution across genres" height={260}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={categories}
                dataKey="count"
                nameKey="category"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={2}
              >
                {categories.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Lists row */}
      <div className="dashboard-grid-2 mb-4">
        <ListCard title="Most Borrowed" subtitle="Top 5 this season">
          {mostBorrowed.length === 0 ? (
            <EmptyState title="No data" />
          ) : (
            mostBorrowed.slice(0, 5).map((b, i) => (
              <RankedListItem
                key={b.bookId}
                rank={i + 1}
                title={b.title}
                subtitle={b.author}
                value={b.borrowCount}
                valueLabel="borrows"
              />
            ))
          )}
        </ListCard>

        <ListCard title="Recent Activity" subtitle="Latest borrows across the library">
          {activity.length === 0 ? (
            <EmptyState title="No activity yet" />
          ) : (
            activity.map((b) => <ActivityItem key={b.id} borrow={b} />)
          )}
        </ListCard>
      </div>

      {/* Stats strip */}
      <div className="dashboard-grid-2">
        <div className="card-base">
          <h4 className="chart-title mb-3">Overdue Breakdown</h4>
          <div className="mini-stat-row">
            <div className="mini-stat">
              <div className="mini-stat-value">{overdueStats.total}</div>
              <div className="mini-stat-label">Total</div>
            </div>
            <div className="mini-stat">
              <div className="mini-stat-value">{overdueStats.under3Days}</div>
              <div className="mini-stat-label">&lt; 3 days</div>
            </div>
            <div className="mini-stat">
              <div className="mini-stat-value">{overdueStats.under7Days}</div>
              <div className="mini-stat-label">3–7 days</div>
            </div>
            <div className="mini-stat">
              <div className="mini-stat-value text-danger">{overdueStats.over7Days}</div>
              <div className="mini-stat-label">&gt; 7 days</div>
            </div>
          </div>
        </div>

        <div className="card-base">
          <h4 className="chart-title mb-3">Fines Summary</h4>
          <div className="mini-stat-row">
            <div className="mini-stat">
              <div className="mini-stat-value text-success">{formatCurrency(fineStats.totalCollected)}</div>
              <div className="mini-stat-label">Collected</div>
            </div>
            <div className="mini-stat">
              <div className="mini-stat-value text-warning">{formatCurrency(fineStats.pending)}</div>
              <div className="mini-stat-label">Pending</div>
            </div>
            <div className="mini-stat">
              <div className="mini-stat-value text-muted">{formatCurrency(fineStats.waived)}</div>
              <div className="mini-stat-label">Waived</div>
            </div>
            <div className="mini-stat">
              <div className="mini-stat-value">{formatCurrency(fineStats.issuedThisMonth)}</div>
              <div className="mini-stat-label">This month</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
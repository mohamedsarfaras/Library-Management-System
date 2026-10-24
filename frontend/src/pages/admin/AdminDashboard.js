import { useEffect, useMemo, useState, useRef } from 'react';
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
  ActivityFeed,
  ChartCard,
  ErrorState,
  ListCard,
  Loading,
  RankedListItem,
  StatCard,
} from '../../components';
import { borrowApi, fineApi, reportApi } from '../../api';
import { formatCurrency } from '../../utils/formatters';
import { useNotifications } from '../../context/NotificationContext';

const PIE_COLORS = ['#4f46e5', '#0d9488', '#f59e0b', '#ef4444', '#0284c7', '#8b5cf6'];

export default function AdminDashboard() {
  const { notify } = useNotifications();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [categories, setCategories] = useState([]);
  const [mostBorrowed, setMostBorrowed] = useState([]);
  const [borrows, setBorrows] = useState([]);
  const [fines, setFines] = useState([]);
  const [overdueStats, setOverdueStats] = useState(null);
  const [fineStats, setFineStats] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [s, m, c, mb, allBorrows, allFines, os, fs] = await Promise.all([
        reportApi.dashboard(),
        reportApi.monthlyBorrowing(),
        reportApi.categories(),
        reportApi.mostBorrowed(),
        borrowApi.all(),
        fineApi.all(),
        reportApi.overdueStats(),
        reportApi.fines(),
      ]);
      setStats(s);
      setMonthly(m);
      setCategories(c);
      setMostBorrowed(mb);
      setBorrows(allBorrows);
      setFines(allFines);
      setOverdueStats(os);
      setFineStats(fs);
    } catch (e) {
      setError(e.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  // 1. Initial Load
  useEffect(() => {
    load();
  }, []);

    // Alert admin of pending waive requests once per load
  const hasAlerted = useRef(false);
  useEffect(() => {
    if (fines.length > 0 && !hasAlerted.current) {
      const pendingWaives = fines.filter((f) => f.waiveRequested && f.status === 'PENDING');
      if (pendingWaives.length > 0) {
        hasAlerted.current = true;
        notify(`You have ${pendingWaives.length} pending waive request(s)`, 'info');
      }
    }
  }, [fines, notify]);

  // 2. DYNAMIC REFRESH: Reload when window gains focus (switching tabs back to app)
  useEffect(() => {
    window.addEventListener('focus', load);
    return () => window.removeEventListener('focus', load);
  }, []);

  //Recent Activity
  const activities = useMemo(() => {
    const list = [];
    const adminName = 'Admin'; // You can replace with currentUser.name if you import AuthContext

    // Borrows and Returns
    borrows.forEach((b) => {
      list.push({ 
        type: 'borrow', 
        title: b.book?.title, 
        subtitle: `${b.user?.name || 'Member'} borrowed`, 
        date: b.borrowDate 
      });
      if (b.status === 'RETURNED' && b.returnDate) {
        list.push({ 
          type: 'return', 
          title: b.book?.title, 
          subtitle: `${b.user?.name || 'Member'} returned`, 
          date: b.returnDate 
        });
      }
    });

    // Fines and Waives
    fines.forEach((f) => {
      list.push({ 
        type: 'fine_issued', 
        title: f.book?.title, 
        subtitle: `Issued to ${f.user?.name || 'Member'} - ${formatCurrency(f.amount)}`, 
        date: f.issuedDate 
      });

      if (f.status === 'PAID' && f.paidDate) {
        list.push({ 
          type: 'fine_paid', 
          title: f.book?.title, 
          subtitle: `${f.user?.name || 'Member'} paid ${formatCurrency(f.amount)}`, 
          date: f.paidDate 
        });
      }

      if (f.status === 'WAIVED') {
        list.push({ 
          type: 'fine_waived', 
          title: f.book?.title, 
          subtitle: `${adminName} waived fine for ${f.user?.name || 'Member'}`, 
          date: f.issuedDate // using issuedDate as fallback since waivedDate isn't stored
        });
      }

      if (f.waiveRequested) {
        list.push({ 
          type: 'waive_request', 
          title: f.book?.title, 
          subtitle: `${f.user?.name || 'Member'} requested waive`, 
          date: f.issuedDate 
        });
      }
    });

    return list;
  }, [borrows, fines]);

  if (loading) return <Loading label="Loading dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!stats) return null;

  return (
    <div className="page-container">
      <div className="mb-5">
        <h1 className="page-title">Admin Dashboard</h1>
        <p className="page-subtitle">
          Library overview - books, members, circulation, and fines at a glance.
        </p>
      </div>

      {/* Stat tiles */}
      <div className="dashboard-grid-5 mb-4">
        <StatCard label="Total Books" value={stats.totalBooks} icon={FiBook} tone="primary" />
        <StatCard 
          label="Total Members" 
          value={stats.totalMembers} 
          icon={FiUsers} 
          tone="accent" 
        />
        <StatCard label="Currently Borrowed" value={stats.currentlyBorrowed} icon={FiBookOpen} tone="info" />
        <StatCard label="Overdue" value={stats.overdue} icon={FiAlertCircle} tone="danger" />
        <StatCard label="Total Fines" value={formatCurrency(stats.totalFines || 0)} icon={FiDollarSign} tone="warning" />
      </div>

      {/* Charts row */}
      <div className="dashboard-grid-2 mb-4">
        <ChartCard title="Monthly Borrowing" subtitle="Last 6 months" height={260}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
              <XAxis dataKey="month" stroke="var(--color-text-muted)" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--color-text-muted)" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 12 }} cursor={{ fill: 'var(--color-surface-2)' }} />
              <Bar dataKey="count" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Books by Category" subtitle="Distribution across genres" height={260}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={categories}
                dataKey="value"
                nameKey="name"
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

      {/* Most Borrowed + Activity */}
      <div className="dashboard-grid-2 mb-4">
        <ListCard title="Most Borrowed" subtitle="Top 5 this season">
          {mostBorrowed.slice(0, 5).map((b, i) => (
            <RankedListItem
              key={b.bookId || b.title}
              rank={i + 1}
              title={b.title}
              subtitle={b.author}
              value={b.borrowCount}
              valueLabel="borrows"
            />
          ))}
        </ListCard>

        <ChartCard title="Recent Activity" subtitle="Library-wide actions" height="auto">
          <ActivityFeed activities={activities} limit={6} />
        </ChartCard>
      </div>

      {/* Stats strip */}
      <div className="dashboard-grid-2">
        <div className="card-base">
          <h4 className="chart-title mb-3">Overdue Breakdown</h4>
          <div className="mini-stat-row">
            <div className="mini-stat">
              <div className="mini-stat-value">{overdueStats?.total || 0}</div>
              <div className="mini-stat-label">Total</div>
            </div>
            <div className="mini-stat">
              <div className="mini-stat-value">{overdueStats?.under3Days || 0}</div>
              <div className="mini-stat-label">&lt; 3 days</div>
            </div>
            <div className="mini-stat">
              <div className="mini-stat-value">{overdueStats?.under7Days || 0}</div>
              <div className="mini-stat-label">3-7 days</div>
            </div>
            <div className="mini-stat">
              <div className="mini-stat-value text-danger">{overdueStats?.over7Days || 0}</div>
              <div className="mini-stat-label">&gt; 7 days</div>
            </div>
          </div>
        </div>

        <div className="card-base">
          <h4 className="chart-title mb-3">Fines Summary</h4>
          <div className="mini-stat-row">
            <div className="mini-stat">
              <div className="mini-stat-value text-success">{formatCurrency(fineStats?.totalCollected || 0)}</div>
              <div className="mini-stat-label">Collected</div>
            </div>
            <div className="mini-stat">
              <div className="mini-stat-value text-warning">{formatCurrency(fineStats?.pending || 0)}</div>
              <div className="mini-stat-label">Pending</div>
            </div>
            <div className="mini-stat">
              <div className="mini-stat-value text-muted">{formatCurrency(fineStats?.waived || 0)}</div>
              <div className="mini-stat-label">Waived</div>
            </div>
            <div className="mini-stat">
              <div className="mini-stat-value">{formatCurrency(fineStats?.issuedThisMonth || 0)}</div>
              <div className="mini-stat-label">This month</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
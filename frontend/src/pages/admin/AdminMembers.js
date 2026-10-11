import { useEffect, useMemo, useState } from 'react';
import {
  FiUsers,
  FiUserCheck,
  FiUserX,
  FiDollarSign,
  FiEye,
  FiUserPlus,
  FiMail,
  FiShield,
  FiShieldOff,
} from 'react-icons/fi';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FilterBar,
  Loading,
  MemberDetailsModal,
  PromoteMemberModal,
  SearchBar,
  StatCard,
} from '../../components';
import { memberApi } from '../../api';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/formatters';

export default function AdminMembers() {
  const { notify } = useNotifications();
  const { user: currentUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [members, setMembers] = useState([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [selected, setSelected] = useState(null);
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  // Promotion flow
  const [promoteOpen, setPromoteOpen] = useState(false);
  const [promoteTarget, setPromoteTarget] = useState(null);
  const [promoting, setPromoting] = useState(false);

  // Demotion flow
  const [demoteTarget, setDemoteTarget] = useState(null);
  const [demoting, setDemoting] = useState(false);

  const fetchMembers = async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch all users — both USER and ADMIN.
      const list = await memberApi.list({ search, status: statusFilter });
      setMembers(list);
    } catch (e) {
      setError(e.message || 'Failed to load members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter]);

  // Refetch when the window regains focus so fine/borrow changes made on other
  // pages are reflected without a hard reload.
  useEffect(() => {
    const onFocus = () => fetchMembers();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter]);

  // Everyone appears in the members table (admins included).
  const sortedMembers = useMemo(() => {
    return [...members].sort((a, b) => a.id - b.id);
  }, [members]);

  const staff = useMemo(
    () => sortedMembers.filter((m) => m.role === 'ADMIN'),
    [sortedMembers]
  );

  const stats = useMemo(() => {
    const total = members.length;
    const active = members.filter((m) => m.active).length;
    const inactive = members.filter((m) => !m.active).length;
    const outstanding = members.reduce(
      (s, m) => s + (m.outstandingFine || 0),
      0
    );
    return { total, active, inactive, outstanding };
  }, [members]);

  const isSelf = (m) => m?.email === currentUser?.email;
  const isLastAdmin = staff.length <= 1;
  const currentUserId = currentUser?.id ?? members.find((m) => m.email === currentUser?.email)?.id;

  // ---------- activate/deactivate ----------
  const handleToggleConfirm = async () => {
    if (!toggleTarget) return;
    setToggling(true);
    try {
      const { member, activate } = toggleTarget;
      if (activate) {
        await memberApi.activate(member.id);
        notify(`${member.name} activated`, 'success');
      } else {
        await memberApi.deactivate(member.id);
        notify(`${member.name} deactivated`, 'success');
      }
      setToggleTarget(null);
      setSelected(null);
      await fetchMembers();
    } catch (e) {
      notify(e.message || 'Action failed', 'error');
    } finally {
      setToggling(false);
    }
  };

  const openToggle = (member, activate) => setToggleTarget({ member, activate });

  // ---------- promote ----------
  const handlePromoteConfirm = async () => {
    if (!promoteTarget) return;
    setPromoting(true);
    try {
      await memberApi.changeRole(promoteTarget.id, 'ADMIN', currentUserId);
      notify(`${promoteTarget.name} now has admin access`, 'success');
      setPromoteTarget(null);
      setPromoteOpen(false);
      await fetchMembers();
    } catch (e) {
      notify(e.message || 'Promotion failed', 'error');
    } finally {
      setPromoting(false);
    }
  };

  // ---------- demote ----------
  const handleDemoteConfirm = async () => {
    if (!demoteTarget) return;
    setDemoting(true);
    try {
      await memberApi.changeRole(demoteTarget.id, 'USER', currentUserId);
      notify(`${demoteTarget.name} is no longer an admin`, 'success');
      setDemoteTarget(null);
      await fetchMembers();
    } catch (e) {
      notify(e.message || 'Demotion failed', 'error');
    } finally {
      setDemoting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="d-flex align-items-start justify-content-between gap-3 mb-4 flex-wrap">
        <div>
          <h1 className="page-title">Members</h1>
          <p className="page-subtitle mb-0">
            Manage all accounts, monitor activity, and control admin access.
          </p>
        </div>
      </div>

      {/* Stats strip */}
      <div className="preview-grid-4 mb-4">
        <StatCard label="Total Members" value={stats.total} icon={FiUsers} tone="primary" />
        <StatCard label="Active" value={stats.active} icon={FiUserCheck} tone="success" />
        <StatCard label="Inactive" value={stats.inactive} icon={FiUserX} tone="muted" />
        <StatCard
          label="Outstanding Fines"
          value={formatCurrency(stats.outstanding)}
          icon={FiDollarSign}
          tone="warning"
        />
      </div>

      {/* Search + Filters */}
      <div className="card-base mb-4">
        <div className="mb-3">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search by name or email..."
          />
        </div>
        <FilterBar
          filters={[
            { key: 'status', label: 'Status', options: ['Active', 'Inactive'] },
          ]}
          values={{ status: statusFilter }}
          onChange={(k, v) => setStatusFilter(v)}
        />
      </div>

      {/* Members table — includes admins */}
      {loading ? (
        <Loading label="Loading members..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchMembers} />
      ) : sortedMembers.length === 0 ? (
        <EmptyState
          icon={FiUsers}
          title="No members found"
          message="Try adjusting your search or filters."
        />
      ) : (
        <div className="table-responsive">
          <table className="table-base">
            <thead>
              <tr>
                <th style={{ width: 60 }}>ID</th>
                <th>Name</th>
                <th>Contact</th>
                <th style={{ width: 110 }}>Role</th>
                <th style={{ width: 110 }}>Borrowed</th>
                <th style={{ width: 130 }}>Outstanding</th>
                <th style={{ width: 110 }}>Status</th>
                <th style={{ width: 150 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sortedMembers.map((m) => {
                const hasFine = (m.outstandingFine || 0) > 0;
                const rowClass = !m.active
                  ? 'row-inactive'
                  : hasFine
                  ? 'row-warning'
                  : '';
                const self = isSelf(m);
                return (
                  <tr key={m.id} className={rowClass}>
                    <td className="text-muted-sm">#{m.id}</td>
                    <td>
                      <div className="cell-name">
                        {m.name}
                        {self && (
                          <span className="badge-status badge-info ms-2">You</span>
                        )}
                      </div>
                      <div className="cell-sub">
                        <FiMail size={11} /> {m.email}
                      </div>
                    </td>
                    <td className="text-muted-sm">{m.phone || '—'}</td>
                    <td>
                      <span
                        className={`badge-status ${
                          m.role === 'ADMIN' ? 'badge-info' : 'badge-muted'
                        }`}
                      >
                        {m.role}
                      </span>
                    </td>
                    <td>
                      <span className="badge-status badge-info">
                        {m.booksBorrowed} active
                      </span>
                    </td>
                    <td>
                      {hasFine ? (
                        <span className="text-danger fw-semibold">
                          {formatCurrency(m.outstandingFine)}
                        </span>
                      ) : (
                        <span className="text-muted-sm">—</span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge-status ${
                          m.active ? 'badge-success' : 'badge-muted'
                        }`}
                      >
                        {m.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex gap-1">
                        <button
                          className="btn-ghost"
                          onClick={() => setSelected(m)}
                          title="View details"
                        >
                          <FiEye size={14} />
                        </button>
                        {!self &&
                          (m.active ? (
                            <button
                              className="btn-ghost text-danger"
                              onClick={() => openToggle(m, false)}
                              title="Deactivate"
                            >
                              <FiUserX size={14} />
                            </button>
                          ) : (
                            <button
                              className="btn-ghost text-success"
                              onClick={() => openToggle(m, true)}
                              title="Activate"
                            >
                              <FiUserCheck size={14} />
                            </button>
                          ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Staff & Admins section */}
      <div className="mt-5">
        <div className="section-head">
          <div>
            <h3 className="section-title">
              <FiShield size={18} className="me-2" />
              Staff &amp; Admins
            </h3>
            <span className="section-sub">
              Users with administrative access · {staff.length}{' '}
              {staff.length === 1 ? 'admin' : 'admins'}
            </span>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => setPromoteOpen(true)}
          >
            <FiUserPlus size={16} className="me-1" /> Grant admin access
          </button>
        </div>

        {staff.length === 0 ? (
          <EmptyState title="No staff accounts" />
        ) : (
          <div className="staff-grid">
            {staff.map((s) => {
              const self = isSelf(s);
              const canRevoke = !self && !isLastAdmin;
              return (
                <div key={s.id} className="staff-card">
                  <div className="staff-avatar">
                    {(s.name || '?')
                      .split(' ')
                      .map((x) => x[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div className="staff-info">
                    <div className="staff-name">
                      {s.name}
                      {self && (
                        <span className="badge-status badge-info ms-2">You</span>
                      )}
                    </div>
                    <div className="staff-email">{s.email}</div>
                  </div>
                  <span className="badge-status badge-info">ADMIN</span>
                  <button
                    className="btn-ghost text-danger staff-revoke"
                    onClick={() => setDemoteTarget(s)}
                    disabled={!canRevoke}
                    title={
                      self
                        ? "You can't revoke your own admin access"
                        : isLastAdmin
                        ? 'Cannot remove the last remaining admin'
                        : 'Revoke admin access'
                    }
                  >
                    <FiShieldOff size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Member details modal */}
      <MemberDetailsModal
        open={!!selected}
        onClose={() => setSelected(null)}
        member={selected}
        onToggleStatus={(m, activate) => openToggle(m, activate)}
      />

      {/* Promote picker */}
      <PromoteMemberModal
        open={promoteOpen}
        onClose={() => setPromoteOpen(false)}
        onPick={(m) => setPromoteTarget(m)}
        excludeIds={staff.map((s) => s.id)}
      />

      {/* Promote confirm */}
      <ConfirmDialog
        open={!!promoteTarget}
        onClose={() => setPromoteTarget(null)}
        onConfirm={handlePromoteConfirm}
        title="Grant admin access?"
        message={`${promoteTarget?.name} will become an ADMIN with full access to books, members, fines, and reports. They'll gain access after their next login.`}
        confirmLabel="Grant admin"
        tone="primary"
        loading={promoting}
      />

      {/* Demote confirm */}
      <ConfirmDialog
        open={!!demoteTarget}
        onClose={() => setDemoteTarget(null)}
        onConfirm={handleDemoteConfirm}
        title="Revoke admin access?"
        message={`${demoteTarget?.name} will be reverted to a regular USER. They'll lose access to admin tools after their next login. Their borrow history is preserved.`}
        confirmLabel="Revoke admin"
        tone="danger"
        loading={demoting}
      />

      {/* Toggle status confirm */}
      <ConfirmDialog
        open={!!toggleTarget}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleToggleConfirm}
        title={toggleTarget?.activate ? 'Activate member?' : 'Deactivate member?'}
        message={
          toggleTarget?.activate
            ? `${toggleTarget?.member?.name} will regain access to the library.`
            : `${toggleTarget?.member?.name} will be unable to log in or borrow books. Existing borrow history is preserved.`
        }
        confirmLabel={toggleTarget?.activate ? 'Activate' : 'Deactivate'}
        tone={toggleTarget?.activate ? 'primary' : 'danger'}
        loading={toggling}
      />
    </div>
  );
}
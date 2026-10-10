import { useEffect, useState } from 'react';
import Modal from './Modal';
import Loading from './Loading';
import EmptyState from './EmptyState';
import { borrowApi, fineApi } from '../api';
import { formatCurrency, formatDate, isOverdue } from '../utils/formatters';
import {
  FiMail,
  FiPhone,
  FiCalendar,
  FiBook,
  FiDollarSign,
  FiUserX,
  FiUserCheck,
} from 'react-icons/fi';

export default function MemberDetailsModal({ open, onClose, member, onToggleStatus }) {
  const [loading, setLoading] = useState(false);
  const [borrows, setBorrows] = useState([]);
  const [fines, setFines] = useState([]);

  useEffect(() => {
    if (!open || !member) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([borrowApi.my(member.id), fineApi.my(member.id)])
      .then(([b, f]) => {
        if (cancelled) return;
        setBorrows(b);
        setFines(f);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, member]);

  if (!member) return null;

  const initials = (member.name || '?')
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const currentBorrows = borrows.filter((b) => b.status === 'BORROWED');
  const pendingFines = fines.filter((f) => f.status === 'PENDING');
  const pendingTotal = pendingFines.reduce((s, f) => s + f.amount, 0);

  return (
    <Modal open={open} onClose={onClose} title="Member details" size="lg">
      {/* Header */}
      <div className="member-header">
        <div className="member-avatar-lg">{initials}</div>
        <div className="member-header-info">
          <h3 className="mb-1">{member.name}</h3>
          <div className="member-header-meta">
            <span>
              <FiMail size={13} /> {member.email}
            </span>
            {member.phone && (
              <span>
                <FiPhone size={13} /> {member.phone}
              </span>
            )}
            <span>
              <FiCalendar size={13} /> Joined {formatDate(member.joinedDate)}
            </span>
          </div>
        </div>
        <span
          className={`badge-status ${
            member.active ? 'badge-success' : 'badge-muted'
          }`}
        >
          {member.active ? 'Active' : 'Inactive'}
        </span>
      </div>

      {/* Stat row */}
      <div className="member-stat-row">
        <div className="member-stat">
          <div className="member-stat-value">{currentBorrows.length}</div>
          <div className="member-stat-label">
            <FiBook size={12} /> Currently borrowed
          </div>
        </div>
        <div className="member-stat">
          <div className="member-stat-value">{member.booksBorrowed ?? currentBorrows.length}</div>
          <div className="member-stat-label">Total borrowed (active)</div>
        </div>
        <div className="member-stat">
          <div
            className={`member-stat-value ${
              pendingTotal > 0 ? 'text-danger' : 'text-success'
            }`}
          >
            {formatCurrency(pendingTotal)}
          </div>
          <div className="member-stat-label">
            <FiDollarSign size={12} /> Outstanding
          </div>
        </div>
      </div>

      <div className="divider" />

      {/* Current borrows */}
      <h4 className="chart-title mb-3">Current Borrows</h4>
      {loading ? (
        <Loading label="Loading borrow history..." />
      ) : currentBorrows.length === 0 ? (
        <EmptyState title="No active borrows" message="This member has no books out right now." />
      ) : (
        <div className="member-borrows">
          {currentBorrows.map((b) => {
            const overdue = isOverdue(b.dueDate);
            return (
              <div key={b.id} className={`member-borrow ${overdue ? 'member-borrow-overdue' : ''}`}>
                <div className="member-borrow-main">
                  <div className="member-borrow-title">{b.book?.title || '—'}</div>
                  <div className="member-borrow-meta">
                    {b.book?.author && <span>{b.book.author} · </span>}
                    Borrowed {formatDate(b.borrowDate)} · Due {formatDate(b.dueDate)}
                  </div>
                </div>
                <span className={`badge-status ${overdue ? 'badge-danger' : 'badge-info'}`}>
                  {overdue ? 'Overdue' : 'Borrowed'}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Fine history preview */}
      {pendingFines.length > 0 && (
        <>
          <div className="divider" />
          <h4 className="chart-title mb-3">Pending Fines</h4>
          <div className="member-borrows">
            {pendingFines.map((f) => (
              <div key={f.id} className="member-borrow member-borrow-warning">
                <div className="member-borrow-main">
                  <div className="member-borrow-title">
                    {f.book?.title || 'Fine'} · {formatCurrency(f.amount)}
                  </div>
                  <div className="member-borrow-meta">
                    {f.reason} · Issued {formatDate(f.issuedDate)}
                  </div>
                </div>
                <span className="badge-status badge-warning">Pending</span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Footer actions */}
      <div className="member-modal-actions">
        {member.active ? (
          <button
            className="btn btn-danger"
            onClick={() => onToggleStatus?.(member, false)}
          >
            <FiUserX size={14} className="me-1" /> Deactivate member
          </button>
        ) : (
          <button
            className="btn btn-primary"
            onClick={() => onToggleStatus?.(member, true)}
          >
            <FiUserCheck size={14} className="me-1" /> Activate member
          </button>
        )}
      </div>
    </Modal>
  );
}
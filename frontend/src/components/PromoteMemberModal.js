import { useEffect, useMemo, useState } from 'react';
import Modal from './Modal';
import SearchBar from './SearchBar';
import EmptyState from './EmptyState';
import Loading from './Loading';
import { memberApi } from '../api';
import { FiUserPlus, FiMail } from 'react-icons/fi';

export default function PromoteMemberModal({ open, onClose, onPick, excludeIds = [] }) {
  const [loading, setLoading] = useState(false);
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setSearch('');
    memberApi
      .list({ role: 'USER' })
      .then((list) => setMembers(list))
      .finally(() => setLoading(false));
  }, [open]);

  const filtered = useMemo(() => {
    const excl = new Set(excludeIds.map(Number));
    return members.filter(
      (m) => !excl.has(m.id) && !(m.role === 'ADMIN')
    );
  }, [members, excludeIds]);

  const visible = useMemo(() => {
    if (!search.trim()) return filtered;
    const s = search.toLowerCase();
    return filtered.filter(
      (m) =>
        m.name.toLowerCase().includes(s) ||
        m.email.toLowerCase().includes(s)
    );
  }, [filtered, search]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Grant admin access"
      size="md"
      footer={
        <button className="btn-ghost" onClick={onClose}>
          Cancel
        </button>
      }
    >
      <p className="text-muted-sm mb-3">
        Choose a member to promote to <strong>ADMIN</strong>. They will gain access
        to admin tools after their next login.
      </p>

      <div className="mb-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search members by name or email..."
        />
      </div>

      {loading ? (
        <Loading label="Loading members..." />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={FiUserPlus}
          title="No members available"
          message={
            search
              ? 'No members match your search.'
              : 'All eligible members are already admins.'
          }
        />
      ) : (
        <div className="promote-list">
          {visible.map((m) => (
            <button
              key={m.id}
              type="button"
              className="promote-row"
              onClick={() => onPick(m)}
            >
              <div className="promote-avatar">
                {(m.name || '?')
                  .split(' ')
                  .map((x) => x[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div className="promote-info">
                <div className="promote-name">{m.name}</div>
                <div className="promote-email">
                  <FiMail size={11} /> {m.email}
                </div>
              </div>
              {!m.active && (
                <span className="badge-status badge-muted">Inactive</span>
              )}
              <span className="badge-status badge-info">USER</span>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}
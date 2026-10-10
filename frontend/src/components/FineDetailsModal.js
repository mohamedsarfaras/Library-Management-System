import Modal from './Modal';
import { formatCurrency, formatDate } from '../utils/formatters';
import { FiCheckCircle, FiSlash, FiClock } from 'react-icons/fi';

const STATUS_META = {
  PENDING: { cls: 'badge-warning', label: 'Pending', Icon: FiClock },
  PAID: { cls: 'badge-success', label: 'Paid', Icon: FiCheckCircle },
  WAIVED: { cls: 'badge-muted', label: 'Waived', Icon: FiSlash },
};

export default function FineDetailsModal({
  open,
  onClose,
  fine,
  onPay,
  onWaive,
  acting = false,
  isAdmin = false,
}) {
  if (!fine) return null;

  const meta = STATUS_META[fine.status] || STATUS_META.PENDING;
  const StatusIcon = meta.Icon;
  const canAct = fine.status === 'PENDING';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Fine details"
      size="md"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose}>
            Close
          </button>
          {canAct && isAdmin && (
            <>
              <button
                className="btn btn-outline-secondary"
                onClick={() => onWaive?.(fine)}
                disabled={acting}
              >
                <FiSlash size={14} className="me-1" /> Waive
              </button>
              <button
                className="btn btn-primary"
                onClick={() => onPay?.(fine)}
                disabled={acting}
              >
                <FiCheckCircle size={14} className="me-1" /> Mark as paid
              </button>
            </>
          )}
        </>
      }
    >
      <div className="fine-details">
        <div className="fine-amount-block">
          <div className="fine-amount">{formatCurrency(fine.amount)}</div>
          <span className={`badge-status ${meta.cls}`}>
            <StatusIcon size={12} className="me-1" />
            {meta.label}
          </span>
        </div>

        <div className="fine-grid">
          <div>
            <div className="detail-label">Book</div>
            <div className="detail-value">{fine.book?.title || '—'}</div>
          </div>
          <div>
            <div className="detail-label">Member</div>
            <div className="detail-value">{fine.user?.name || '—'}</div>
          </div>
          <div>
            <div className="detail-label">Borrow Date</div>
            <div className="detail-value">{formatDate(fine.borrow?.borrowDate)}</div>
          </div>
          <div>
            <div className="detail-label">Due Date</div>
            <div className="detail-value">{formatDate(fine.borrow?.dueDate)}</div>
          </div>
          <div>
            <div className="detail-label">Issued Date</div>
            <div className="detail-value">{formatDate(fine.issuedDate)}</div>
          </div>
          <div>
            <div className="detail-label">Paid Date</div>
            <div className="detail-value">
              {fine.paidDate ? formatDate(fine.paidDate) : '—'}
            </div>
          </div>
        </div>

        <div className="divider" />

        <div className="detail-label">Reason</div>
        <p className="detail-value mb-0">{fine.reason}</p>
      </div>
    </Modal>
  );
}
import Modal from './Modal';
import { formatCurrency, formatDate } from '../utils/formatters';
import {
  FiCheckCircle,
  FiSlash,
  FiClock,
  FiEdit3,
  FiX,
} from 'react-icons/fi';

const STATUS_META = {
  PENDING: { cls: 'badge-warning', label: 'Pending', Icon: FiClock },
  PAID: { cls: 'badge-muted', label: 'Paid', Icon: FiCheckCircle },
  WAIVED: { cls: 'badge-muted', label: 'Waived', Icon: FiSlash },
};

export default function FineDetailsModal({
  open,
  onClose,
  fine,
  onPay,
  onWaive,
  onRequestWaive,
  onAcceptWaive,
  onDeclineWaive,
  acting = false,
  isAdmin = false,
}) {
  if (!fine) return null;

  const meta = STATUS_META[fine.status] || STATUS_META.PENDING;
  const StatusIcon = meta.Icon;
  const canAct = fine.status === 'PENDING';
  const waiveRequested = fine.waiveRequested && fine.status === 'PENDING';
  const showAcceptDecline = isAdmin && waiveRequested;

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

          {canAct && isAdmin && !showAcceptDecline && (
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

          {canAct && isAdmin && showAcceptDecline && (
            <>
              <button
                className="btn btn-outline-danger"
                onClick={() => onDeclineWaive?.(fine)}
                disabled={acting}
              >
                <FiX size={14} className="me-1" /> Decline waive
              </button>
              <button
                className="btn btn-primary"
                onClick={() => onAcceptWaive?.(fine)}
                disabled={acting}
              >
                <FiCheckCircle size={14} className="me-1" /> Accept & waive
              </button>
            </>
          )}

          {canAct && !isAdmin && (
            <>
              <button
                className="btn btn-outline-secondary"
                onClick={() => onRequestWaive?.(fine)}
                disabled={acting || waiveRequested}
              >
                <FiEdit3 size={14} className="me-1" />
                {waiveRequested ? 'Waive requested' : 'Request waive'}
              </button>
              <button
                className="btn btn-primary"
                onClick={() => onPay?.(fine)}
                disabled={acting}
              >
                <FiCheckCircle size={14} className="me-1" /> Pay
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

        {waiveRequested && (
          <div className="waive-request-banner" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FiEdit3 size={14} />
            <span>User requested to be waived.</span>
          </div>
        )}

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
            <div className="detail-value">
              {fine.borrow?.borrowDate
                ? formatDate(fine.borrow.borrowDate)
                : '—'}
            </div>
          </div>
          <div>
            <div className="detail-label">Due Date</div>
            <div className="detail-value">
              {fine.borrow?.dueDate ? formatDate(fine.borrow.dueDate) : '—'}
            </div>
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
import { FiAlertCircle } from 'react-icons/fi';

export default function ErrorState({
  title = 'Something went wrong',
  message = 'Please try again.',
  onRetry = null,
}) {
  return (
    <div className="empty-state error-state">
      <div className="empty-icon empty-icon-danger">
        <FiAlertCircle size={26} />
      </div>
      <h4 className="empty-title">{title}</h4>
      {message && <p className="empty-msg">{message}</p>}
      {onRetry && (
        <button className="btn btn-primary mt-3" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
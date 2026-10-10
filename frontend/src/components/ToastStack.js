import { FiCheckCircle, FiAlertCircle, FiInfo, FiX } from 'react-icons/fi';
import { useNotifications } from '../context/NotificationContext';

const ICONS = {
  success: FiCheckCircle,
  error: FiAlertCircle,
  info: FiInfo,
};

export default function ToastStack() {
  const { toasts } = useNotifications();

  if (!toasts.length) return null;

  return (
    <div className="toast-stack">
      {toasts.map((t) => {
        const Icon = ICONS[t.type] || FiInfo;
        return (
          <div key={t.id} className={`toast-item toast-${t.type}`}>
            <Icon size={18} />
            <span>{t.message}</span>
          </div>
        );
      })}
    </div>
  );
}
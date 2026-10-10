import { Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { APP_NAME } from '../utils/constants';

export default function AuthLayout() {
  const { isAuthenticated, isAdmin } = useAuth();

  if (isAuthenticated) {
    return <Navigate to={isAdmin ? '/admin/dashboard' : '/user/dashboard'} replace />;
  }

  return (
    <div className="auth-shell">
      <div className="auth-brand">
        <span className="sidebar-brand-dot" />
        <span>{APP_NAME}</span>
      </div>
      <div className="auth-card">
        <Outlet />
      </div>
      <div className="auth-footer">Library Management System · v0.1</div>
    </div>
  );
}
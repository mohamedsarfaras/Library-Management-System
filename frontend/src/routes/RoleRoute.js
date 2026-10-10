import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RoleRoute({ role }) {
  const { user } = useAuth();

  if (!user) return <Navigate to="/signin" replace />;

  if (user.role !== role) {
    // Send them to their own dashboard
    const fallback = user.role === 'ADMIN' ? '/admin/dashboard' : '/user/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
}
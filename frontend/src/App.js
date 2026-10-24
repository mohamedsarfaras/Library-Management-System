import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WishlistProvider } from './context/WishlistContext';
import { SettingsProvider } from './context/SettingsContext';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute from './routes/ProtectedRoute';
import RoleRoute from './routes/RoleRoute';
import AuthLayout from './layouts/AuthLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ToastStack from './components/ToastStack';

import SignIn from './pages/auth/SignIn';
import SignUp from './pages/auth/SignUp';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminBooks from './pages/admin/AdminBooks';
import AdminMembers from './pages/admin/AdminMembers';
import AdminFinesReports from './pages/admin/AdminFinesReports';

import UserDashboard from './pages/user/UserDashboard';
import UserBooks from './pages/user/UserBooks';
import UserMyBooks from './pages/user/UserMyBooks';
import UserFinesReports from './pages/user/UserFinesReports';

import Settings from './pages/Settings';

// Wrapper to force re-mount on focus
function DynamicPage({ children }) {
  const [key, setKey] = useState(Date.now());
  useEffect(() => {
    const handleFocus = () => setKey(Date.now());
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, []);
  return <div key={key}>{children}</div>;
}

// Wrapper to reset notifications when the user changes
function NotificationWrapper({ children }) {
  const { user } = useAuth();
  return (
    <NotificationProvider key={user?.id || 'logged-out'}>
      {children}
    </NotificationProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <SettingsProvider>
        <AuthProvider>
          <WishlistProvider>
            <NotificationWrapper>
              <Routes>
                <Route element={<AuthLayout />}>
                  <Route path="/signin" element={<SignIn />} />
                  <Route path="/signup" element={<SignUp />} />
                </Route>

                <Route element={<ProtectedRoute />}>
                  <Route element={<RoleRoute role="ADMIN" />}>
                    <Route element={<DashboardLayout />}>
                      <Route path="/admin/dashboard" element={<DynamicPage><AdminDashboard /></DynamicPage>} />
                      <Route path="/admin/books" element={<DynamicPage><AdminBooks /></DynamicPage>} />
                      <Route path="/admin/members" element={<DynamicPage><AdminMembers /></DynamicPage>} />
                      <Route path="/admin/fines-reports" element={<DynamicPage><AdminFinesReports /></DynamicPage>} />
                    </Route>
                  </Route>

                  <Route element={<RoleRoute role="USER" />}>
                    <Route element={<DashboardLayout />}>
                      <Route path="/user/dashboard" element={<DynamicPage><UserDashboard /></DynamicPage>} />
                      <Route path="/user/books" element={<DynamicPage><UserBooks /></DynamicPage>} />
                      <Route path="/user/my-books" element={<DynamicPage><UserMyBooks /></DynamicPage>} />
                      <Route path="/user/fines-reports" element={<DynamicPage><UserFinesReports /></DynamicPage>} />
                    </Route>
                  </Route>

                  <Route element={<DashboardLayout />}>
                    <Route path="/settings" element={<DynamicPage><Settings /></DynamicPage>} />
                  </Route>
                </Route>

                <Route path="/" element={<Navigate to="/signin" replace />} />
                <Route path="*" element={<Navigate to="/signin" replace />} />
              </Routes>

              <ToastStack />
            </NotificationWrapper>
          </WishlistProvider>
        </AuthProvider>
      </SettingsProvider>
    </BrowserRouter>
  );
}
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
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

export default function App() {
  return (
    <BrowserRouter>
      <SettingsProvider>
        <AuthProvider>
          <WishlistProvider>
            <NotificationProvider>
              <Routes>
                <Route element={<AuthLayout />}>
                  <Route path="/signin" element={<SignIn />} />
                  <Route path="/signup" element={<SignUp />} />
                </Route>

                <Route element={<ProtectedRoute />}>
                  <Route element={<RoleRoute role="ADMIN" />}>
                    <Route element={<DashboardLayout />}>
                      <Route path="/admin/dashboard" element={<AdminDashboard />} />
                      <Route path="/admin/books" element={<AdminBooks />} />
                      <Route path="/admin/members" element={<AdminMembers />} />
                      <Route path="/admin/fines-reports" element={<AdminFinesReports />} />
                    </Route>
                  </Route>

                  <Route element={<RoleRoute role="USER" />}>
                    <Route element={<DashboardLayout />}>
                      <Route path="/user/dashboard" element={<UserDashboard />} />
                      <Route path="/user/books" element={<UserBooks />} />
                      <Route path="/user/my-books" element={<UserMyBooks />} />
                      <Route path="/user/fines-reports" element={<UserFinesReports />} />
                    </Route>
                  </Route>

                  <Route element={<DashboardLayout />}>
                    <Route path="/settings" element={<Settings />} />
                  </Route>
                </Route>

                <Route path="/" element={<Navigate to="/signin" replace />} />
                <Route path="*" element={<Navigate to="/signin" replace />} />
              </Routes>

              <ToastStack />
            </NotificationProvider>
          </WishlistProvider>
        </AuthProvider>
      </SettingsProvider>
    </BrowserRouter>
  );
}
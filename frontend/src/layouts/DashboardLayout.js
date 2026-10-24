import { useState, useEffect, useRef } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAuth();
  const { notify } = useNotifications();
  const hasWelcomed = useRef(false);

  // Trigger Welcome Toast safely once
  useEffect(() => {
    if (user?.name && !hasWelcomed.current) {
      hasWelcomed.current = true;
      notify(`Welcome back, ${user.name.split(' ')[0]}!`, 'success');
    }
  }, [user?.name, notify]);

  return (
    <div className="app-shell">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="app-main d-flex flex-column" style={{ minHeight: '100vh' }}>
        <Header onMenuClick={() => setSidebarOpen(true)} />
        <main className="app-content flex-grow-1">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}
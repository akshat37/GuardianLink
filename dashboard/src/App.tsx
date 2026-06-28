import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/authStore';
import { authApi } from './lib/api';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { BottomNav } from './components/layout/BottomNav';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import History from './pages/History';
import Contacts from './pages/Contacts';
import Settings from './pages/Settings';
import RiderSim from './pages/RiderSim';
import NotFound from './pages/NotFound';

const queryClient = new QueryClient();

function ProtectedRoute() {
  const { isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <Header />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar />
        {/* pb-16 on mobile reserves space above the bottom nav */}
        <main className="flex-1 overflow-y-auto pb-16 md:pb-0">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  );
}

function AppInit({ children }: { children: React.ReactNode }) {
  const { restoreFromStorage, logout } = useAuthStore();

  useEffect(() => {
    restoreFromStorage();
    const token = localStorage.getItem('gl_token');
    if (token) {
      authApi.getMe().catch(() => logout());
    }
  }, [restoreFromStorage, logout]);

  return <>{children}</>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppInit>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/history" element={<History />} />
              <Route path="/contacts" element={<Contacts />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/rider" element={<RiderSim />} />
            </Route>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AppInit>
      </BrowserRouter>
      <Toaster position="top-right" />
    </QueryClientProvider>
  );
}

import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AppProvider, useApp } from './context/AppContext';

import Layout from './components/Layout';
import Login from './pages/Login';
import PWAInstallPrompt from './components/PWAInstallPrompt';
import PWANotificationManager from './components/PWANotificationManager';
import Dashboard from './pages/Dashboard';

const Members = lazy(() => import('./pages/Members'));
const Rides = lazy(() => import('./pages/Rides'));
const KmManagement = lazy(() => import('./pages/KmManagement'));
const Announcements = lazy(() => import('./pages/Announcements'));
const Archive = lazy(() => import('./pages/Archive'));
const Meetings = lazy(() => import('./pages/Meetings'));
const Treasury = lazy(() => import('./pages/Treasury'));
const Birthdays = lazy(() => import('./pages/Birthdays'));
const Rules = lazy(() => import('./pages/Rules'));
const Profile = lazy(() => import('./pages/Profile'));
const Feedbacks = lazy(() => import('./pages/Feedbacks'));
const AdminLogs = lazy(() => import('./pages/AdminLogs'));
const MemberOfMonth = lazy(() => import('./pages/MemberOfMonth'));
const Guests = lazy(() => import('./pages/Guests'));
const YearlyReport = lazy(() => import('./pages/YearlyReport'));

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("TRCC Panel Hata Yakalandı:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  handleClearCacheAndReset = () => {
    localStorage.clear();
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080808] flex items-center justify-center p-4 text-white font-sans">
          <div className="max-w-md w-full bg-[#111] border-2 border-[#e40615] rounded-2xl p-6 text-center space-y-4 shadow-[0_0_50px_rgba(228,6,21,0.2)]">
            <div className="w-14 h-14 bg-[#e4061522] border border-[#e40615] text-[#e40615] rounded-full flex items-center justify-center mx-auto text-2xl font-bold font-stencil">
              !
            </div>
            <h2 className="text-xl font-stencil text-white">TRCC PANEL GÜVENLİK MODU</h2>
            <p className="text-[#888] text-xs leading-relaxed">
              Sisteminizde beklenmeyen bir arayüz hatası oluştu. Ekranın kararmasını önlemek için sayfa korumaya alındı.
            </p>
            {this.state.error?.message && (
              <div className="p-3 bg-[#0a0a0a] border border-[#222] rounded-lg text-left text-xs font-mono text-[#e40615] break-words">
                {this.state.error.message}
              </div>
            )}
            <div className="flex flex-col gap-2 pt-2">
              <button onClick={this.handleReset} className="w-full py-2.5 bg-[#efbc4b] text-black font-stencil text-sm rounded-lg hover:bg-[#f9cc5e] transition-all cursor-pointer">
                🔄 SAYFAYI YENİLE
              </button>
              <button onClick={this.handleClearCacheAndReset} className="w-full py-2.5 bg-[#1a1a1a] text-[#aaa] font-stencil text-xs rounded-lg hover:bg-[#222] hover:text-white transition-all cursor-pointer">
                🧹 Önbelleği Temizle & Sıfırla
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const PrivateRoute = ({ children }) => {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/login" replace />;
  return children;
};

const AppRoutes = () => {
  const { currentUser } = useApp();
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-[50vh]"><div className="w-7 h-7 rounded-full border-2 border-[#efbc4b] border-t-transparent animate-spin" /></div>}>
      <Routes>
        <Route path="/login" element={currentUser ? <Navigate to="/" replace /> : <Login />} />
        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index element={<Dashboard />} />
          <Route path="members" element={<Members />} />
          <Route path="rides" element={<Rides />} />
          <Route path="km-management" element={<KmManagement />} />
          <Route path="announcements" element={<Announcements />} />
          <Route path="guests" element={<Guests />} />
          <Route path="archive" element={<Archive />} />
          <Route path="yearly-report" element={<YearlyReport />} />
          <Route path="birthdays" element={<Birthdays />} />
          <Route path="meetings" element={<Meetings />} />
          <Route path="treasury" element={<Treasury />} />
          <Route path="rules" element={<Rules />} />
          <Route path="profile" element={<Profile />} />
          <Route path="feedbacks" element={<Feedbacks />} />
          <Route path="admin-logs" element={<AdminLogs />} />
          <Route path="member-of-month" element={<MemberOfMonth />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <Toaster
            position="top-center"
            containerStyle={{
              top: 'max(16px, calc(env(safe-area-inset-top) + 8px))',
            }}
            toastOptions={{
              style: { background: '#111', color: '#fff', border: '1px solid #222', fontSize: '13px' },
              success: { iconTheme: { primary: '#efbc4b', secondary: '#000' } },
              error: { iconTheme: { primary: '#e40615', secondary: '#fff' } },
            }}
          />
          <PWAInstallPrompt />
          <PWANotificationManager />
          <AppRoutes />
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}

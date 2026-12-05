import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider, useApp } from './context/AppContext';
import { ThemeProvider } from './context/ThemeContext';
import { LayoutProvider } from './context/LayoutContext';

// Pages
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { HybridScheduler } from './pages/HybridScheduler';
import { VMManagement } from './pages/VMManagement';
import { VMDetails } from './pages/VMDetails';
import { Optimization } from './pages/Optimization';
import { CostAnalysis } from './pages/CostAnalysis';
import { History } from './pages/History';
import { Reports } from './pages/Reports';
import { Admin } from './pages/Admin';
import { Settings } from './pages/Settings';

// Shell Components
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Toast } from './components/Toast';

// Protected App Layout Shell
const AppLayout: React.FC = () => {
  const { isAuthenticated, loading } = useAuth();
  const { toast } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 text-slate-400 text-xs font-sans">
        <div className="flex items-center gap-2.5">
          <span className="w-4 h-4 rounded-full border-2 border-slate-700 border-t-blue-500 animate-spin" />
          <span>Verifying session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Helper to resolve title & subtitle for Header
  const getHeaderMeta = () => {
    const path = location.pathname;
    if (path.startsWith('/vms/')) {
      return { title: 'Instance Telemetry', subtitle: 'Node resource metrics and scheduling profile' };
    }
    switch (path) {
      case '/dashboard':
        return { title: 'Infrastructure Overview', subtitle: 'Fleet utilization, spend, and scheduling activity' };
      case '/scheduler':
        return { title: 'Hybrid Scheduler', subtitle: 'HCF + SJF + Round Robin simulation, Gantt timelines, and ablation' };
      case '/vms':
        return { title: 'Virtual Machines', subtitle: 'Compute inventory and instance controls' };
      case '/optimization':
        return { title: 'Optimization', subtitle: 'Rightsizing recommendations and schedule policies' };
      case '/cost-analysis':
        return { title: 'Cost Analysis', subtitle: 'Multi-cloud spend breakdown and projections' };
      case '/history':
        return { title: 'Audit History', subtitle: 'Operational events and rightsizing timeline' };
      case '/reports':
        return { title: 'Reports', subtitle: 'Monthly financial and utilization exports' };
      case '/admin':
        return { title: 'Administration', subtitle: 'Organization roles and access controls' };
      case '/settings':
        return { title: 'Settings', subtitle: 'Account preferences, layout, and alert thresholds' };
      default:
        return { title: 'OptiSched-X', subtitle: 'Intelligent Hybrid Scheduling for Cloud Scheduler' };
    }
  };

  const meta = getHeaderMeta();

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 font-sans antialiased overflow-hidden">
      {/* Persistent Left Sidebar */}
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <Header pageTitle={meta.title} pageSubtitle={meta.subtitle} setMobileOpen={setMobileOpen} />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Global Toast */}
      {toast && <Toast message={toast.message} type={toast.type} />}
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <LayoutProvider>
        <AuthProvider>
          <AppProvider>
            <BrowserRouter>
              <Routes>
                {/* Public Auth Routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* Protected App Shell Routes */}
                <Route element={<AppLayout />}>
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/scheduler" element={<HybridScheduler />} />
                  <Route path="/vms" element={<VMManagement />} />
                  <Route path="/vms/:id" element={<VMDetails />} />
                  <Route path="/optimization" element={<Optimization />} />
                  <Route path="/cost-analysis" element={<CostAnalysis />} />
                  <Route path="/history" element={<History />} />
                  <Route path="/reports" element={<Reports />} />
                  <Route path="/admin" element={<Admin />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </AppProvider>
        </AuthProvider>
      </LayoutProvider>
    </ThemeProvider>
  );
}

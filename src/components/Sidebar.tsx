import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Cpu,
  Server,
  Sliders,
  DollarSign,
  History,
  FileText,
  ShieldAlert,
  Settings,
  LogOut,
  ChevronRight,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { useLayout } from '../context/LayoutContext';

interface SidebarProps {
  mobileOpen?: boolean;
  setMobileOpen?: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, setMobileOpen }) => {
  const { user, logout } = useAuth();
  const { optimizations } = useApp();
  const { isDark, toggleTheme } = useTheme();
  const { isSidebarCollapsed, toggleSidebarCollapse } = useLayout();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const pendingOptCount = optimizations.length;

  const navItems = [
    { name: 'Overview', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Hybrid Scheduler', path: '/scheduler', icon: Cpu },
    { name: 'Virtual Machines', path: '/vms', icon: Server },
    {
      name: 'Optimization',
      path: '/optimization',
      icon: Sliders,
      count: pendingOptCount > 0 ? pendingOptCount : undefined,
    },
    { name: 'Cost Analysis', path: '/cost-analysis', icon: DollarSign },
    { name: 'Audit History', path: '/history', icon: History },
    { name: 'Reports', path: '/reports', icon: FileText },
    ...(user?.role === 'Admin' ? [{ name: 'Administration', path: '/admin', icon: ShieldAlert }] : []),
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  const sidebarContent = (
    <div
      className={`flex flex-col h-full bg-slate-900 border-r border-slate-800 text-slate-300 select-none transition-all duration-200 ${
        isSidebarCollapsed ? 'w-16' : 'w-60'
      }`}
    >
      {/* Brand Header */}
      <div className="h-14 px-4 border-b border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-7 h-7 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 20 20"
              className="w-4 h-4 text-slate-100"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="square"
            >
              <rect x="3" y="3" width="6" height="6" />
              <rect x="11" y="3" width="6" height="4" />
              <rect x="3" y="11" width="4" height="6" />
              <rect x="9" y="9" width="8" height="8" stroke="#3b82f6" />
            </svg>
          </div>
          {!isSidebarCollapsed && (
            <div className="min-w-0">
              <div className="font-semibold text-sm text-white tracking-tight truncate">
                OptiSched-X
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                Cloud Scheduler
              </div>
            </div>
          )}
        </div>

        {setMobileOpen && (
          <button
            onClick={() => setMobileOpen(false)}
            className="md:hidden text-slate-400 hover:text-white p-1"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            title={isSidebarCollapsed ? item.name : undefined}
            onClick={() => setMobileOpen && setMobileOpen(false)}
            className={({ isActive }) =>
              `relative flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] transition-colors ${
                isActive
                  ? 'bg-slate-800 text-white font-medium'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 font-normal'
              } ${isSidebarCollapsed ? 'justify-center px-0' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                <div className={`flex items-center ${isSidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                  <item.icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-blue-400' : 'text-slate-500'
                    }`}
                  />
                  {!isSidebarCollapsed && <span>{item.name}</span>}
                </div>

                {!isSidebarCollapsed && item.count !== undefined && (
                  <span className="text-[11px] font-mono tabular-nums text-slate-400">
                    {item.count}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer Controls */}
      <div className="p-3 border-t border-slate-800 space-y-2.5">
        <div className={`flex items-center ${isSidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              className="w-7 h-7 rounded-md object-cover border border-slate-800 shrink-0"
            />
          ) : (
            <div className="w-7 h-7 rounded-md bg-slate-800 text-slate-300 font-medium flex items-center justify-center text-xs shrink-0">
              {user?.name?.slice(0, 2).toUpperCase() || 'OP'}
            </div>
          )}

          {!isSidebarCollapsed && (
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-white truncate">{user?.name}</div>
              <div className="text-[11px] text-slate-500 truncate">{user?.role}</div>
            </div>
          )}
        </div>

        {!isSidebarCollapsed ? (
          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleTheme}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-md text-xs text-slate-300 transition-colors"
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-slate-400" /> : <Moon className="w-3.5 h-3.5 text-slate-400" />}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </button>
            <button
              onClick={handleLogout}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-md text-xs text-slate-300 hover:text-rose-400 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        ) : (
          <button
            onClick={toggleSidebarCollapse}
            title="Expand sidebar"
            className="w-full py-1.5 flex items-center justify-center text-slate-400 hover:text-white bg-slate-950 rounded-md border border-slate-800"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:flex shrink-0 h-screen sticky top-0 z-30">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen && setMobileOpen(false)}
          />
          <div className="relative flex-1 max-w-xs w-full z-10">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};

import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  RefreshCw,
  Sun,
  Moon,
  Menu,
  X,
  AlertTriangle,
  Sliders,
  CheckCircle,
  Server,
  FileText,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';

interface HeaderProps {
  pageTitle: string;
  pageSubtitle?: string;
  setMobileOpen?: (open: boolean) => void;
}

export const Header: React.FC<HeaderProps> = ({ pageTitle, pageSubtitle, setMobileOpen }) => {
  const { user } = useAuth();
  const {
    notifications,
    markNotificationRead,
    clearNotifications,
    refreshData,
    vms,
    reports,
    activityLogs,
    optimizations,
  } = useApp();

  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    refreshData();
    setTimeout(() => {
      setIsRefreshing(false);
    }, 700);
  };

  const searchResults = searchQuery.trim()
    ? {
        vms: vms.filter(
          (v) =>
            v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            v.provider.toLowerCase().includes(searchQuery.toLowerCase()) ||
            v.region.toLowerCase().includes(searchQuery.toLowerCase())
        ),
        reports: reports.filter(
          (r) =>
            r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            r.description.toLowerCase().includes(searchQuery.toLowerCase())
        ),
        history: activityLogs
          .filter(
            (a) =>
              a.vmName.toLowerCase().includes(searchQuery.toLowerCase()) ||
              a.action.toLowerCase().includes(searchQuery.toLowerCase())
          )
          .slice(0, 4),
        optimizations: optimizations.filter(
          (o) =>
            o.vmName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            o.type.toLowerCase().includes(searchQuery.toLowerCase())
        ),
      }
    : null;

  const totalResultsCount = searchResults
    ? searchResults.vms.length +
      searchResults.reports.length +
      searchResults.history.length +
      searchResults.optimizations.length
    : 0;

  const getNotifIcon = (type: string) => {
    switch (type) {
      case 'critical':
        return <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />;
      case 'savings':
        return <Sliders className="w-3.5 h-3.5 text-amber-400" />;
      case 'success':
        return <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />;
      default:
        return <Bell className="w-3.5 h-3.5 text-blue-400" />;
    }
  };

  return (
    <header className="sticky top-0 z-20 h-14 bg-slate-900 border-b border-slate-800 text-slate-100 px-4 sm:px-6 flex items-center shrink-0">
      <div className="flex items-center justify-between gap-4 w-full max-w-7xl mx-auto">
        {/* Left Page Title & Mobile Toggle */}
        <div className="flex items-center gap-3 min-w-0">
          {setMobileOpen && (
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}

          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-white tracking-tight truncate">
              {pageTitle}
            </h1>
            {pageSubtitle && (
              <p className="text-[11px] text-slate-500 hidden lg:block truncate">
                {pageSubtitle}
              </p>
            )}
          </div>
        </div>

        {/* Search Bar */}
        <div ref={searchRef} className="relative flex-1 max-w-sm hidden sm:block">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search instances, reports, recommendations..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSearchDropdown(true);
              }}
              onFocus={() => setShowSearchDropdown(true)}
              className="w-full bg-slate-950 border border-slate-800 rounded-md pl-8 pr-7 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {showSearchDropdown && searchResults && (
            <div className="absolute left-0 right-0 top-full mt-1.5 bg-slate-900 border border-slate-800 rounded-lg shadow-xl overflow-hidden z-50 text-xs max-h-96 overflow-y-auto">
              <div className="px-3 py-2 bg-slate-950 border-b border-slate-800 text-[11px] text-slate-400 flex justify-between">
                <span>Search results</span>
                <span className="font-mono tabular-nums text-slate-300">{totalResultsCount}</span>
              </div>

              {totalResultsCount === 0 ? (
                <div className="p-4 text-center text-slate-500 text-xs">
                  No matching items for &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                <div className="p-1.5 space-y-2">
                  {searchResults.vms.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                        <Server className="w-3 h-3" /> Instances
                      </div>
                      {searchResults.vms.map((vm) => (
                        <div
                          key={vm.id}
                          onClick={() => {
                            navigate(`/vms/${vm.id}`);
                            setShowSearchDropdown(false);
                            setSearchQuery('');
                          }}
                          className="px-2 py-1.5 hover:bg-slate-800 rounded cursor-pointer flex items-center justify-between"
                        >
                          <span className="font-mono text-slate-200">{vm.name}</span>
                          <span className="text-[11px] text-slate-500">
                            {vm.provider} &middot; {vm.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {searchResults.optimizations.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                        <Sliders className="w-3 h-3" /> Recommendations
                      </div>
                      {searchResults.optimizations.map((opt) => (
                        <div
                          key={opt.id}
                          onClick={() => {
                            navigate('/optimization');
                            setShowSearchDropdown(false);
                            setSearchQuery('');
                          }}
                          className="px-2 py-1.5 hover:bg-slate-800 rounded cursor-pointer flex items-center justify-between"
                        >
                          <span className="text-slate-200">
                            {opt.vmName}: {opt.type}
                          </span>
                          <span className="text-[11px] text-emerald-400 font-mono tabular-nums">
                            ₹{opt.potentialSavingsMonthly}/mo
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {searchResults.reports.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                        <FileText className="w-3 h-3" /> Reports
                      </div>
                      {searchResults.reports.map((rep) => (
                        <div
                          key={rep.id}
                          onClick={() => {
                            navigate('/reports');
                            setShowSearchDropdown(false);
                            setSearchQuery('');
                          }}
                          className="px-2 py-1.5 hover:bg-slate-800 rounded cursor-pointer flex items-center justify-between"
                        >
                          <span className="text-slate-200 truncate max-w-xs">{rep.title}</span>
                          <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                            {rep.generatedDate}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleRefresh}
            title="Refresh telemetry"
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-blue-400' : ''}`} />
          </button>

          <button
            onClick={toggleTheme}
            title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Notifications */}
          <div ref={notifRef} className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md relative transition-colors flex items-center gap-1"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="text-[11px] font-mono tabular-nums font-medium text-rose-400">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-1.5 w-80 sm:w-96 bg-slate-900 border border-slate-800 rounded-lg shadow-xl z-50 overflow-hidden">
                <div className="px-3.5 py-2.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Notifications</span>
                  {notifications.length > 0 && (
                    <button
                      onClick={clearNotifications}
                      className="text-[11px] text-slate-400 hover:text-rose-400 transition-colors"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-800">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      No notifications.
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => {
                          markNotificationRead(notif.id);
                          if (notif.link) navigate(notif.link);
                          setShowNotifications(false);
                        }}
                        className={`p-3 text-xs cursor-pointer hover:bg-slate-800/50 transition-colors flex items-start gap-2.5 ${
                          !notif.read ? 'bg-blue-600/5' : ''
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">{getNotifIcon(notif.type)}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <span className="font-medium text-slate-200 truncate">{notif.title}</span>
                            <span className="text-[10px] text-slate-500 font-mono shrink-0">
                              {notif.timestamp}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 line-clamp-2">{notif.message}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="hidden lg:flex items-center gap-1.5 pl-2.5 ml-1 border-l border-slate-800 text-xs">
            <span className="font-medium text-slate-200">{user?.name?.split(' ')[0]}</span>
            <span className="text-slate-600">&middot;</span>
            <span className="text-slate-400">{user?.role}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

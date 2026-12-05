import React, { useState } from 'react';
import { Save, Check, Sun, Moon, Monitor, RotateCcw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { useLayout } from '../context/LayoutContext';
import { AlertsConfiguration } from '../components/AlertsConfiguration';

export const Settings: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const { showToast } = useApp();
  const { setTheme, isDark } = useTheme();
  const {
    metrics: layoutMetrics,
    mode: layoutMode,
    density,
    setLayoutMode,
    setDensity,
    resetLayoutDefaults,
  } = useLayout();

  const [activeTab, setActiveTab] = useState<
    'profile' | 'appearance' | 'layout' | 'alerts' | 'notifications' | 'security'
  >('profile');

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [org, setOrg] = useState(user?.organization || 'OptiSched-X Enterprise');

  const [costAlerts, setCostAlerts] = useState(true);
  const [vmAlerts, setVmAlerts] = useState(true);
  const [optAlerts, setOptAlerts] = useState(true);

  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ name, email, organization: org });
    showToast('Profile settings saved.');
  };

  const handleSaveNotifs = (e: React.FormEvent) => {
    e.preventDefault();
    showToast('Notification preferences updated.');
  };

  const handleSaveSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPass) return;
    setCurrentPass('');
    setNewPass('');
    showToast('Password updated.');
  };

  const tabs: {
    id: 'profile' | 'appearance' | 'layout' | 'alerts' | 'notifications' | 'security';
    label: string;
  }[] = [
    { id: 'profile', label: 'Profile' },
    { id: 'appearance', label: 'Appearance' },
    { id: 'layout', label: 'Smart Layout' },
    { id: 'alerts', label: 'Alerts & Thresholds' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'security', label: 'Security' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white tracking-tight">Settings</h2>
        <p className="text-xs text-slate-400 mt-1">
          Manage profile details, display density, spending thresholds, and security credentials.
        </p>
      </div>

      {/* Underline Tab Bar */}
      <div className="flex items-center gap-6 border-b border-slate-800 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-blue-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Profile */}
      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-4 max-w-xl text-xs"
        >
          <h3 className="text-sm font-semibold text-white pb-2.5 border-b border-slate-800">
            User Profile
          </h3>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-white"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-white font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Organization</label>
            <input
              type="text"
              value={org}
              onChange={(e) => setOrg(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-white"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Role</label>
            <input
              type="text"
              disabled
              value={user?.role}
              className="w-full bg-slate-950/60 border border-slate-800 rounded-md px-3 py-2 text-slate-500"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md text-xs inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Profile</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Appearance */}
      {activeTab === 'appearance' && (
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-5 max-w-xl text-xs">
          <div className="pb-2.5 border-b border-slate-800">
            <h3 className="text-sm font-semibold text-white">Display Theme</h3>
            <p className="text-slate-400 mt-0.5">
              Choose the interface color scheme for OptiSched-X.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                setTheme('dark');
                showToast('Dark theme activated', 'info');
              }}
              className={`p-4 rounded-md border text-left transition-colors space-y-2.5 ${
                isDark
                  ? 'bg-slate-800/60 border-blue-500'
                  : 'bg-slate-950 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <Moon className="w-4 h-4 text-slate-300" />
                {isDark && <Check className="w-4 h-4 text-blue-400" />}
              </div>
              <div>
                <div className="font-semibold text-white text-sm">Dark</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Neutral charcoal workspace for extended console sessions.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setTheme('light');
                showToast('Light theme activated', 'info');
              }}
              className={`p-4 rounded-md border text-left transition-colors space-y-2.5 ${
                !isDark
                  ? 'bg-blue-50 border-blue-600'
                  : 'bg-slate-950 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <Sun className="w-4 h-4 text-amber-500" />
                {!isDark && <Check className="w-4 h-4 text-blue-600" />}
              </div>
              <div>
                <div className={`font-semibold text-sm ${!isDark ? 'text-slate-900' : 'text-white'}`}>
                  Light
                </div>
                <div className={`text-[11px] mt-0.5 ${!isDark ? 'text-slate-600' : 'text-slate-400'}`}>
                  Crisp paper-white surfaces for daytime reading and exports.
                </div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: Smart Layout */}
      {activeTab === 'layout' && (
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-6 max-w-2xl text-xs">
          <div className="border-b border-slate-800 pb-3 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Smart Layout & Viewport Grid</h3>
              <p className="text-slate-400 mt-0.5">
                Adapts column counts, spacing density, and sidebar state to your display size.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                resetLayoutDefaults();
                showToast('Layout settings restored to automatic defaults', 'info');
              }}
              className="px-3 py-1.5 bg-slate-950 hover:bg-slate-800 text-slate-300 text-xs font-medium rounded-md border border-slate-800 inline-flex items-center gap-1.5 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          <div className="flex items-center justify-between py-2.5 px-3.5 bg-slate-950 border border-slate-800 rounded-md">
            <span className="text-slate-300 font-medium inline-flex items-center gap-2">
              <Monitor className="w-4 h-4 text-slate-400" />
              Active Display Profile
            </span>
            <span className="font-mono text-blue-400 font-medium">
              {layoutMetrics.isMobile
                ? 'Mobile'
                : layoutMetrics.isTablet
                ? 'Tablet'
                : layoutMetrics.isUltraWide
                ? 'Ultra-Wide Desktop'
                : 'Standard Desktop'}
            </span>
          </div>

          <div className="space-y-2.5">
            <label className="block text-slate-300 font-medium">Layout Mode</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  {
                    id: 'auto',
                    title: 'Auto Responsive',
                    desc: 'Computes columns and spacing automatically from viewport width.',
                  },
                  {
                    id: 'compact',
                    title: 'Compact Grid',
                    desc: '4–5 column dense grid with tight padding for operations monitoring.',
                  },
                  {
                    id: 'expanded',
                    title: 'Comfort Stack',
                    desc: '2–3 column layout with generous vertical spacing.',
                  },
                  {
                    id: 'master-detail',
                    title: 'Split-Pane Canvas',
                    desc: 'Side-by-side list navigation with persistent detail view.',
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setLayoutMode(item.id);
                    showToast(`Layout set to ${item.title}`, 'info');
                  }}
                  className={`p-3.5 rounded-md border text-left transition-colors space-y-1 ${
                    layoutMode === item.id
                      ? 'bg-slate-800/60 border-blue-500'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white text-xs">{item.title}</span>
                    {layoutMode === item.id && <Check className="w-3.5 h-3.5 text-blue-400" />}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-slate-800">
            <label className="block text-slate-300 font-medium">Component Density</label>
            <div className="grid grid-cols-3 gap-3">
              {(['compact', 'comfortable', 'spacious'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDensity(d);
                    showToast(`Density set to ${d}`, 'info');
                  }}
                  className={`py-2 px-3 rounded-md border capitalize text-center font-medium text-xs transition-colors ${
                    density === d
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Alerts & Thresholds */}
      {activeTab === 'alerts' && <AlertsConfiguration />}

      {/* Tab 5: Notifications */}
      {activeTab === 'notifications' && (
        <form
          onSubmit={handleSaveNotifs}
          className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-4 max-w-xl text-xs"
        >
          <h3 className="text-sm font-semibold text-white pb-2.5 border-b border-slate-800">
            Notification Preferences
          </h3>

          <div className="divide-y divide-slate-800">
            <label className="flex items-center justify-between py-3 cursor-pointer">
              <div>
                <span className="font-medium text-white block">Cost Anomaly Alerts</span>
                <span className="text-[11px] text-slate-400">
                  Receive alerts when compute spend rises above baseline thresholds.
                </span>
              </div>
              <input
                type="checkbox"
                checked={costAlerts}
                onChange={(e) => setCostAlerts(e.target.checked)}
                className="w-4 h-4 rounded accent-blue-600"
              />
            </label>

            <label className="flex items-center justify-between py-3 cursor-pointer">
              <div>
                <span className="font-medium text-white block">Instance Health Alerts</span>
                <span className="text-[11px] text-slate-400">
                  Notify when an instance enters Warning or Critical state.
                </span>
              </div>
              <input
                type="checkbox"
                checked={vmAlerts}
                onChange={(e) => setVmAlerts(e.target.checked)}
                className="w-4 h-4 rounded accent-blue-600"
              />
            </label>

            <label className="flex items-center justify-between py-3 cursor-pointer">
              <div>
                <span className="font-medium text-white block">Optimization Digest</span>
                <span className="text-[11px] text-slate-400">
                  Alert when new idle or overprovisioned instances are detected.
                </span>
              </div>
              <input
                type="checkbox"
                checked={optAlerts}
                onChange={(e) => setOptAlerts(e.target.checked)}
                className="w-4 h-4 rounded accent-blue-600"
              />
            </label>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md text-xs inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Preferences</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 6: Security */}
      {activeTab === 'security' && (
        <form
          onSubmit={handleSaveSecurity}
          className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-4 max-w-xl text-xs"
        >
          <h3 className="text-sm font-semibold text-white pb-2.5 border-b border-slate-800">
            Change Password
          </h3>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Current Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={currentPass}
              onChange={(e) => setCurrentPass(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-white font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">New Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-white font-mono"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md text-xs inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Update Password</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

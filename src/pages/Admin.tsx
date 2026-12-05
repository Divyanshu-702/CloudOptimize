import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Users,
  Settings,
  UserPlus,
  Trash2,
  Edit3,
  ShieldCheck,
  Activity,
  Sliders,
  CheckCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { userService } from '../services/api';
import { User, UserRole } from '../types';

export const Admin: React.FC = () => {
  const { user } = useAuth();
  const { showToast, vms, optimizations, activityLogs } = useApp();

  const [userList, setUserList] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('Manager');
  const [newUserOrg, setNewUserOrg] = useState('OptiSched-X Enterprise');
  const [showAddUser, setShowAddUser] = useState(false);

  // Optimization Rules Config
  const [rules, setRules] = useState([
    { id: 1, name: 'Low CPU Downsizing', threshold: 'CPU < 25% sustained', action: 'Downsize VM instance', enabled: true },
    { id: 2, name: 'Low RAM Recovery', threshold: 'RAM < 30%', action: 'Reduce RAM memory allocation', enabled: true },
    { id: 3, name: 'Idle VM Auto-Stop', threshold: 'CPU < 5% & RAM < 15%', action: 'Schedule or Stop idle VM', enabled: true },
    { id: 4, name: 'High Spend Flagging', threshold: 'Monthly spend > ₹8,000', action: 'Recommend 1-Year Savings Plan', enabled: true },
    { id: 5, name: 'Unattached Storage', threshold: 'Storage utilization < 30%', action: 'Purge orphaned disk snapshots', enabled: true },
    { id: 6, name: 'CPU Bottleneck Escalation', threshold: 'CPU > 85%', action: 'Trigger scaling warning', enabled: true },
  ]);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await userService.getAll();
      if (res.data?.success) {
        setUserList(
          res.data.data.map((u: any) => ({
            ...u,
            role: (u.role.charAt(0).toUpperCase() + u.role.slice(1).toLowerCase()) as UserRole,
            status: u.status === 'ACTIVE' ? 'Active' : 'Deactivated',
            lastLogin: u.lastLogin ? new Date(u.lastLogin).toLocaleString() : 'Never',
          }))
        );
      }
    } catch (e: any) {
      showToast(e.response?.data?.message || 'Failed to fetch users', 'error');
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'Admin') {
      fetchUsers();
    }
  }, [user]);

  // Non-admin block
  if (user?.role !== 'Admin') {
    return (
      <div className="p-12 bg-slate-900 border border-slate-800 rounded-2xl text-center space-y-4 max-w-lg mx-auto my-12">
        <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-white font-mono">Access Restricted</h2>
        <p className="text-xs text-slate-400">
          The Admin Panel requires the <strong className="text-white">Admin</strong> role. Your current role is <strong className="text-blue-400">{user?.role}</strong>.
        </p>
      </div>
    );
  }

  const handleAddUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) return;

    try {
      const res = await userService.create({
        name: newUserName.trim(),
        email: newUserEmail.trim(),
        role: newUserRole.toUpperCase(),
        organization: newUserOrg,
      });

      if (res.data?.success) {
        showToast('User invited successfully to OptiSched-X', 'success');
        setNewUserName('');
        setNewUserEmail('');
        setShowAddUser(false);
        fetchUsers();
      }
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to create user', 'error');
    }
  };

  const handleUpdateRole = async (id: string, newRole: string) => {
    try {
      const res = await userService.updateRole(id, newRole.toUpperCase());
      if (res.data?.success) {
        showToast(res.data.message || 'Role updated', 'success');
        fetchUsers();
      }
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to update role', 'error');
    }
  };

  const handleToggleStatus = async (id: string) => {
    try {
      const res = await userService.toggleStatus(id);
      if (res.data?.success) {
        showToast(res.data.message || 'Status updated', 'success');
        fetchUsers();
      }
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to toggle status', 'error');
    }
  };

  const handleDeleteUser = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to permanently remove ${name}?`)) return;
    try {
      const res = await userService.delete(id);
      if (res.data?.success) {
        showToast(res.data.message || 'User deleted', 'success');
        fetchUsers();
      }
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to delete user', 'error');
    }
  };

  const toggleRule = (ruleId: number) => {
    setRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, enabled: !r.enabled } : r))
    );
    showToast('Optimization rule preference updated', 'info');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white font-mono tracking-tight flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-blue-400" />
            Admin & Security Control Panel
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">Manage organization users, role permissions, and optimization automation rules.</p>
        </div>

        <button
          onClick={() => setShowAddUser(!showAddUser)}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs transition-all shadow-sm flex items-center gap-2"
        >
          <UserPlus className="w-4 h-4" />
          <span>{showAddUser ? 'Cancel' : 'Invite User'}</span>
        </button>
      </div>

      {/* Add User Drawer Form */}
      {showAddUser && (
        <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4 shadow-lg">
          <h3 className="text-xs font-bold text-white font-mono uppercase tracking-wider">Invite New Team Member</h3>

          <form onSubmit={handleAddUserSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div>
              <label className="block text-slate-400 mb-1">Full Name</label>
              <input
                type="text"
                required
                placeholder="Rohan Varma"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Email</label>
              <input
                type="email"
                required
                placeholder="rohan@company.com"
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Role</label>
              <select
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
              >
                <option value="Admin">Admin</option>
                <option value="Manager">Manager</option>
                <option value="User">User</option>
                <option value="Viewer">Viewer</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-colors shadow-sm"
              >
                Create Account
              </button>
            </div>
          </form>
        </div>
      )}

      {/* System Telemetry Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs">
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <span className="text-slate-400 text-[10px] uppercase block">Total System Users</span>
            <span className="text-2xl font-bold text-white">{userList.length} Active Accounts</span>
          </div>
          <Users className="w-6 h-6 text-blue-400" />
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <span className="text-slate-400 text-[10px] uppercase block">Managed Cloud Fleet</span>
            <span className="text-2xl font-bold text-emerald-400">{vms.length} Instances</span>
          </div>
          <Activity className="w-6 h-6 text-emerald-400" />
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <span className="text-slate-400 text-[10px] uppercase block">Security Mode</span>
            <span className="text-2xl font-bold text-amber-400">RBAC Enforced</span>
          </div>
          <ShieldCheck className="w-6 h-6 text-amber-400" />
        </div>
      </div>

      {/* User Management Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-xs font-bold text-white font-mono uppercase tracking-wider">
            User Management & Role Permissions
          </h2>
          {loadingUsers && <span className="text-xs text-slate-400">Loading...</span>}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-slate-950 text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="p-3.5">Name</th>
                <th className="p-3.5">Email</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Last Login</th>
                <th className="p-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300 font-mono">
              {userList.map((u) => (
                <tr key={u.id} className="hover:bg-slate-800/40">
                  <td className="p-3.5 font-bold text-white">{u.name}</td>
                  <td className="p-3.5 text-slate-400">{u.email}</td>
                  <td className="p-3.5">
                    <select
                      value={u.role}
                      onChange={(e) => handleUpdateRole(u.id, e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-blue-300 font-bold"
                    >
                      <option value="Admin">Admin</option>
                      <option value="Manager">Manager</option>
                      <option value="User">User</option>
                      <option value="Viewer">Viewer</option>
                    </select>
                  </td>
                  <td className="p-3.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      u.status === 'Active' ? 'bg-emerald-950 text-emerald-300 border-emerald-800' : 'bg-rose-950 text-rose-300 border-rose-800'
                    }`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-400 text-[11px]">{u.lastLogin}</td>
                  <td className="p-3.5 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleToggleStatus(u.id)}
                        className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] transition-colors"
                      >
                        {u.status === 'Active' ? 'Deactivate' : 'Activate'}
                      </button>

                      {u.id !== user?.id && (
                        <button
                          onClick={() => handleDeleteUser(u.id, u.name)}
                          className="p-1 text-rose-400 hover:text-rose-300 transition-colors"
                          title="Delete User"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Optimization Rule Engine Settings */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              Automated Optimization Rule Engine
            </h2>
          </div>
          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">
            Engine Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex items-start justify-between gap-3 text-xs font-mono"
            >
              <div className="space-y-1">
                <div className="font-bold text-white flex items-center gap-2">
                  <span>{rule.name}</span>
                </div>
                <div className="text-[11px] text-amber-400 font-semibold">{rule.threshold}</div>
                <div className="text-[10px] text-slate-400 font-sans">Action: {rule.action}</div>
              </div>

              <button
                onClick={() => toggleRule(rule.id)}
                className={`px-2 py-1 rounded text-[10px] font-bold transition-colors ${
                  rule.enabled ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-slate-800 text-slate-500'
                }`}
              >
                {rule.enabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

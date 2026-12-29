'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthGuard } from '@/components/layout/auth-guard';
import { useAuthStore } from '@/lib/store';
import { formatDate } from '@/lib/utils';
import { Plus, Search, Shield, UserCheck, User as UserIcon, Loader2, X, Trash2 } from 'lucide-react';

interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: 'user' | 'agent' | 'admin';
  department_id: number | null;
  department_name: string | null;
  department_default_priority: string | null;
  created_at: string;
}

interface DepartmentOption {
  id: number;
  name: string;
  default_priority: string;
}

const ROLE_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  admin: { label: 'Admin', color: 'text-red-400', bg: 'bg-red-400/10 border border-red-400/20' },
  agent: { label: 'Agent', color: 'text-amber-400', bg: 'bg-amber-400/10 border border-amber-400/20' },
  user: { label: 'User', color: 'text-sky-400', bg: 'bg-sky-400/10 border border-sky-400/20' },
};

export default function AdminUsersPage() {
  const { user: currentUser } = useAuthStore();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminUserRow | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user' as 'user' | 'agent' | 'admin',
    department_id: '',
  });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [uRes, dRes] = await Promise.all([
        fetch('/api/admin/users', { credentials: 'include' }),
        fetch('/api/admin/departments', { credentials: 'include' }),
      ]);
      if (!uRes.ok) throw new Error('Failed to load users.');
      const uData = await uRes.json();
      const dData = dRes.ok ? await dRes.json() : { data: [] };
      setUsers(uData.data ?? []);
      setDepartments(dData.data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', email: '', password: '', role: 'user', department_id: departments[0]?.id ? String(departments[0].id) : '' });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (u: AdminUserRow) => {
    setEditing(u);
    setForm({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      department_id: u.department_id ? String(u.department_id) : '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {
        name: form.name,
        email: form.email,
        role: form.role,
        department_id: form.department_id ? Number(form.department_id) : null,
      };
      if (form.password) payload.password = form.password;

      const url = editing ? `/api/admin/users/${editing.id}` : '/api/admin/users';
      const method = editing ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message ?? `HTTP ${res.status}`);
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save user.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (u: AdminUserRow) => {
    if (u.id === currentUser?.id) return;
    if (!window.confirm(`Delete user "${u.name}" (${u.email})? This cannot be undone.`)) return;
    setDeletingId(u.id);
    setError('');
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message ?? `HTTP ${res.status}`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user.');
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AuthGuard requiredRole="admin">
      <DashboardLayout>
        <div className="space-y-5 slide-in">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-white">User Management</h2>
              <p className="text-sm text-slate-500 mt-0.5">{filtered.length} users (live Neon DB)</p>
            </div>
            <button
              id="add-user-btn"
              onClick={openCreate}
              className="flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add User
            </button>
          </div>

          {error && (
            <div className="px-3 py-2.5 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              id="user-search"
              type="text"
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 pl-9 pr-4 bg-white/5 border border-white/10 rounded-lg text-sm text-slate-300 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500/50 max-w-sm"
            />
          </div>

          <div className="bg-[#13181f] border border-white/[0.07] rounded-xl overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center py-14 text-slate-500 text-sm">
                <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading users...
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/[0.07]">
                    <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">User</th>
                    <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Department</th>
                    <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Role</th>
                    <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden lg:table-cell">Joined</th>
                    <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => {
                    const roleCfg = ROLE_CONFIG[u.role] ?? ROLE_CONFIG.user;
                    const isSelf = u.id === currentUser?.id;
                    return (
                      <tr key={u.id} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
                              {u.name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-medium text-white text-sm">{u.name} {isSelf && <span className="text-[10px] text-sky-400">(you)</span>}</p>
                              <p className="text-xs text-slate-500">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 hidden md:table-cell">
                          <span className="text-xs text-slate-300">{u.department_name ?? '-'}</span>
                          {u.department_default_priority === 'critical' && (
                            <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-red-500/15 text-red-400 border border-red-500/20">Critical</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${roleCfg.bg} ${roleCfg.color}`}>
                            {u.role === 'admin' && <Shield className="w-2.5 h-2.5" />}
                            {u.role === 'agent' && <UserCheck className="w-2.5 h-2.5" />}
                            {u.role === 'user' && <UserIcon className="w-2.5 h-2.5" />}
                            {roleCfg.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 hidden lg:table-cell">
                          <span className="text-xs text-slate-500">{formatDate(u.created_at)}</span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <button onClick={() => openEdit(u)} className="text-xs text-sky-400 hover:text-sky-300 transition-colors">
                              Edit
                            </button>
                            <button
                              disabled={isSelf || deletingId === u.id}
                              onClick={() => handleDelete(u)}
                              className="text-xs text-red-400 hover:text-red-300 disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1"
                              title={isSelf ? 'Cannot delete your own account' : 'Delete user'}
                            >
                              {deletingId === u.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                              Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Add/Edit User Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
            <form onSubmit={handleSave} className="w-full max-w-md bg-[#13181f] border border-white/10 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">{editing ? 'Edit User' : 'Add User'}</h3>
                <button type="button" onClick={() => setModalOpen(false)} className="text-slate-500 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Full Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Email *</label>
                <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">{editing ? 'New Password (optional)' : 'Password * (min 6 chars)'}</label>
                <input required={!editing} minLength={6} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Role</label>
                  <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as 'user' | 'agent' | 'admin' })} className="w-full h-10 px-3 bg-[#1a2029] border border-white/10 rounded-lg text-sm text-white">
                    <option value="user">User</option>
                    <option value="agent">Agent</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Department</label>
                  <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} className="w-full h-10 px-3 bg-[#1a2029] border border-white/10 rounded-lg text-sm text-white">
                    <option value="">None</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.name} ({d.default_priority})</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg bg-white/5 text-sm text-slate-300">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-sm font-semibold text-white disabled:opacity-60">
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        )}
      </DashboardLayout>
    </AuthGuard>
  );
}

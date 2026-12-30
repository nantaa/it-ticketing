'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthGuard } from '@/components/layout/auth-guard';
import { AvatarInitials } from '@/components/ui/avatar-initials';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useAuthStore } from '@/lib/store';
import { formatDate } from '@/lib/utils';
import { Plus, Search, Loader2, X, Trash2 } from 'lucide-react';

interface AdminUserRow {
  id: number;
  name: string;
  email: string;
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

const ROLE_LABEL: Record<string, string> = {
  admin: 'Admin',
  agent: 'Penanggung Jawab',
  user: 'User',
};

export default function AdminUsersPage() {
  const { user: currentUser } = useAuthStore();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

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
  const [pendingDelete, setPendingDelete] = useState<AdminUserRow | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [uRes, dRes] = await Promise.all([
        fetch('/api/admin/users', { credentials: 'include' }),
        fetch('/api/admin/departments', { credentials: 'include' }),
      ]);
      if (!uRes.ok) throw new Error('Gagal memuat daftar pengguna.');
      const uData = await uRes.json();
      const dData = dRes.ok ? await dRes.json() : { data: [] };
      setUsers(uData.data ?? []);
      setDepartments(dData.data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat daftar pengguna.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      email: '',
      password: '',
      role: 'user',
      department_id: departments[0]?.id ? String(departments[0].id) : '',
    });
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
      const res = await fetch(url, {
        method: editing ? 'PUT' : 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message ?? `HTTP ${res.status}`);
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengguna.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete || pendingDelete.id === currentUser?.id) return;
    const u = pendingDelete;
    setDeletingId(u.id);
    setError('');
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message ?? `HTTP ${res.status}`);
      setPendingDelete(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus pengguna.');
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  const inputClass =
    'w-full h-10 px-3 bg-white border border-[#DCE1E7] rounded-md text-sm text-[#111827] focus:outline-none focus:border-[#0F3D6E] focus:ring-2 focus:ring-[#0F3D6E]/10';

  return (
    <AuthGuard requiredRole="admin">
      <DashboardLayout>
        <div className="space-y-6 slide-in">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 pb-4 border-b border-[#DCE1E7]">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#111827]">Manajemen pengguna</h2>
              <p className="text-sm text-[#4B5563] mt-1 tabular">{filtered.length} pengguna terdaftar.</p>
            </div>
            <button
              id="add-user-btn"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 h-9 px-4 bg-[#0F3D6E] hover:bg-[#0B2E54] text-white text-sm font-semibold rounded-md transition-colors"
            >
              <Plus className="w-4 h-4" /> Tambah pengguna
            </button>
          </div>

          {error && (
            <div className="px-3.5 py-2.5 bg-[#FEF2F2] border border-[#FCA5A5] rounded-md text-sm text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" />
            <input
              id="user-search"
              type="text"
              placeholder="Cari nama atau email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${inputClass} pl-9`}
            />
          </div>

          {loading ? (
            <div className="bg-white border border-[#DCE1E7] rounded-lg flex items-center justify-center py-14 text-[#6B7280] text-sm">
              <Loader2 className="w-4 h-4 animate-spin mr-2" /> Memuat pengguna...
            </div>
          ) : (
            <>
              {/* Mobile Card List */}
              <div className="md:hidden space-y-2.5">
                {filtered.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <div key={u.id} className="bg-white border border-[#DCE1E7] rounded-lg p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <AvatarInitials name={u.name} size="md" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#111827] truncate">
                            {u.name} {isSelf && <span className="text-xs font-normal text-[#0F3D6E]">(Anda)</span>}
                          </p>
                          <p className="text-xs text-[#6B7280] truncate">{u.email}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5563]">
                        <span>{u.department_name ?? '-'} · {ROLE_LABEL[u.role] ?? u.role}</span>
                        <div className="flex items-center gap-3">
                          <button onClick={() => openEdit(u)} className="text-[#0F3D6E] font-medium hover:underline">
                            Ubah
                          </button>
                          <button
                            disabled={isSelf}
                            onClick={() => setPendingDelete(u)}
                            className="text-[#B91C1C] font-medium hover:underline disabled:opacity-30"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block bg-white border border-[#DCE1E7] rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F6F7F9] border-b border-[#DCE1E7]">
                      <tr>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Pengguna</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Departemen</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Peran</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563] hidden lg:table-cell">Bergabung</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFF2F5]">
                      {filtered.map((u) => {
                        const isSelf = u.id === currentUser?.id;
                        return (
                          <tr key={u.id} className="hover:bg-[#F6F7F9] transition-colors">
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <AvatarInitials name={u.name} size="sm" />
                                <div>
                                  <p className="font-semibold text-[#111827]">{u.name} {isSelf && <span className="text-xs font-normal text-[#0F3D6E]">(Anda)</span>}</p>
                                  <p className="text-xs text-[#6B7280]">{u.email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-[#374151]">
                              {u.department_name ?? '-'}
                              {u.department_default_priority === 'critical' && (
                                <span className="ml-1.5 text-[#B91C1C] font-semibold">(Utama)</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-xs font-medium text-[#374151]">
                              {ROLE_LABEL[u.role] ?? u.role}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-[#6B7280] hidden lg:table-cell tabular">
                              {formatDate(u.created_at)}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-3 text-xs">
                                <button onClick={() => openEdit(u)} className="text-[#0F3D6E] font-medium hover:underline">
                                  Ubah
                                </button>
                                <button
                                  disabled={isSelf || deletingId === u.id}
                                  onClick={() => setPendingDelete(u)}
                                  className="text-[#B91C1C] font-medium hover:underline disabled:opacity-30 disabled:cursor-not-allowed inline-flex items-center gap-1"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  Hapus
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        <ConfirmDialog
          open={Boolean(pendingDelete)}
          title="Hapus pengguna?"
          description={`Pengguna "${pendingDelete?.name ?? ''}" (${pendingDelete?.email ?? ''}) akan dihapus permanen.`}
          confirmLabel="Hapus pengguna"
          loading={deletingId !== null}
          onConfirm={confirmDelete}
          onCancel={() => setPendingDelete(null)}
        />

        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <form onSubmit={handleSave} className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white border border-[#DCE1E7] rounded-xl p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#111827]">{editing ? 'Ubah pengguna' : 'Tambah pengguna'}</h3>
                <button type="button" onClick={() => setModalOpen(false)} className="text-[#6B7280] hover:text-[#111827]">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <label className="block text-xs text-[#4B5563] mb-1">Nama lengkap *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs text-[#4B5563] mb-1">Email *</label>
                <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs text-[#4B5563] mb-1">{editing ? 'Kata sandi baru (opsional)' : 'Kata sandi * (min 6 karakter)'}</label>
                <input required={!editing} minLength={6} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputClass} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#4B5563] mb-1">Peran</label>
                  <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as 'user' | 'agent' | 'admin' })} className={inputClass}>
                    <option value="user">User</option>
                    <option value="agent">Penanggung Jawab</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#4B5563] mb-1">Departemen</label>
                  <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} className={inputClass}>
                    <option value="">Tidak ada</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.name} ({d.default_priority})</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="h-9 px-4 rounded-md border border-[#DCE1E7] bg-white text-sm text-[#374151] hover:bg-[#F6F7F9]">Batal</button>
                <button type="submit" disabled={saving} className="h-9 px-4 rounded-md bg-[#0F3D6E] hover:bg-[#0B2E54] text-sm font-semibold text-white disabled:opacity-60">
                  {saving ? 'Menyimpan...' : editing ? 'Simpan' : 'Buat pengguna'}
                </button>
              </div>
            </form>
          </div>
        )}
      </DashboardLayout>
    </AuthGuard>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthGuard } from '@/components/layout/auth-guard';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Plus, Loader2, X, Trash2 } from 'lucide-react';

interface AdminCategoryRow {
  id: number;
  name: string;
  description: string | null;
  service_type: 'it' | 'uiux' | 'dkv';
  estimated_turnaround_hours: number;
}

const SERVICE_LABEL: Record<string, string> = {
  it: 'IT Support',
  uiux: 'UI / UX',
  dkv: 'DKV (Design)',
};

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<AdminCategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategoryRow | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    service_type: 'it' as 'it' | 'uiux' | 'dkv',
    estimated_turnaround_hours: '24',
  });
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AdminCategoryRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/categories', { credentials: 'include' });
      if (!res.ok) throw new Error('Gagal memuat kategori.');
      const d = await res.json();
      setCategories(d.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat kategori.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', description: '', service_type: 'it', estimated_turnaround_hours: '24' });
    setModalOpen(true);
  };

  const openEdit = (cat: AdminCategoryRow) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      description: cat.description ?? '',
      service_type: cat.service_type,
      estimated_turnaround_hours: String(cat.estimated_turnaround_hours),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const url = editing ? `/api/admin/categories/${editing.id}` : '/api/admin/categories';
      const res = await fetch(url, {
        method: editing ? 'PUT' : 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          description: form.description || null,
          service_type: form.service_type,
          estimated_turnaround_hours: Number(form.estimated_turnaround_hours) || 24,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message ?? `HTTP ${res.status}`);
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan kategori.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/categories/${pendingDelete.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message ?? `HTTP ${res.status}`);
      setPendingDelete(null);
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus kategori.');
    } finally {
      setDeleting(false);
    }
  };

  const inputClass =
    'w-full h-10 px-3 bg-white border border-[#DCE1E7] rounded-md text-sm text-[#111827] focus:outline-none focus:border-[#0F3D6E] focus:ring-2 focus:ring-[#0F3D6E]/10';

  return (
    <AuthGuard requiredRole="admin">
      <DashboardLayout>
        <div className="space-y-6 slide-in max-w-4xl">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 pb-4 border-b border-[#DCE1E7]">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#111827]">Kategori layanan</h2>
              <p className="text-sm text-[#4B5563] mt-1 tabular">{categories.length} kategori aktif.</p>
            </div>
            <button
              id="add-category-btn"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 h-9 px-4 bg-[#0F3D6E] hover:bg-[#0B2E54] text-white text-sm font-semibold rounded-md transition-colors"
            >
              <Plus className="w-4 h-4" /> Tambah kategori
            </button>
          </div>

          {error && (
            <div className="px-3.5 py-2.5 bg-[#FEF2F2] border border-[#FCA5A5] rounded-md text-sm text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="bg-white border border-[#DCE1E7] rounded-lg overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center py-14 text-[#6B7280] text-sm">
                <Loader2 className="w-4 h-4 animate-spin mr-2" /> Memuat kategori...
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-[#F6F7F9] border-b border-[#DCE1E7]">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Kategori</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Tim</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Estimasi</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF2F5]">
                  {categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-[#F6F7F9] transition-colors">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#111827]">{cat.name}</p>
                        {cat.description && <p className="text-xs text-[#6B7280]">{cat.description}</p>}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#374151]">
                        {SERVICE_LABEL[cat.service_type] ?? cat.service_type}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#4B5563] tabular">
                        {cat.estimated_turnaround_hours} jam
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3 text-xs">
                          <button onClick={() => openEdit(cat)} className="text-[#0F3D6E] font-medium hover:underline">Ubah</button>
                          <button onClick={() => setPendingDelete(cat)} className="text-[#B91C1C] font-medium hover:underline inline-flex items-center gap-1">
                            <Trash2 className="w-3 h-3" /> Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <ConfirmDialog
          open={Boolean(pendingDelete)}
          title="Hapus kategori?"
          description={`Kategori "${pendingDelete?.name ?? ''}" akan dihapus dari daftar layanan.`}
          confirmLabel="Hapus kategori"
          loading={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setPendingDelete(null)}
        />

        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <form onSubmit={handleSave} className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white border border-[#DCE1E7] rounded-xl p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#111827]">{editing ? 'Ubah kategori' : 'Tambah kategori'}</h3>
                <button type="button" onClick={() => setModalOpen(false)} className="text-[#6B7280] hover:text-[#111827]">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <label className="block text-xs text-[#4B5563] mb-1">Nama kategori *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs text-[#4B5563] mb-1">Deskripsi</label>
                <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputClass} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#4B5563] mb-1">Tim</label>
                  <select value={form.service_type} onChange={(e) => setForm({ ...form, service_type: e.target.value as 'it' | 'uiux' | 'dkv' })} className={inputClass}>
                    <option value="it">IT Support</option>
                    <option value="uiux">UI / UX</option>
                    <option value="dkv">DKV (Design)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#4B5563] mb-1">Estimasi (jam)</label>
                  <input type="number" min={1} max={720} value={form.estimated_turnaround_hours} onChange={(e) => setForm({ ...form, estimated_turnaround_hours: e.target.value })} className={inputClass} />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="h-9 px-4 rounded-md border border-[#DCE1E7] bg-white text-sm text-[#374151] hover:bg-[#F6F7F9]">Batal</button>
                <button type="submit" disabled={saving} className="h-9 px-4 rounded-md bg-[#0F3D6E] hover:bg-[#0B2E54] text-sm font-semibold text-white disabled:opacity-60">
                  {saving ? 'Menyimpan...' : editing ? 'Simpan' : 'Buat kategori'}
                </button>
              </div>
            </form>
          </div>
        )}
      </DashboardLayout>
    </AuthGuard>
  );
}

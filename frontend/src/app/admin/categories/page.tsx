'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthGuard } from '@/components/layout/auth-guard';
import { Plus, Tag, Loader2, X, Trash2 } from 'lucide-react';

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

  const loadCategories = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/categories', { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to load categories.');
      const d = await res.json();
      setCategories(d.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load categories.');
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
      setError(err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: AdminCategoryRow) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    setError('');
    try {
      const res = await fetch(`/api/admin/categories/${cat.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message ?? `HTTP ${res.status}`);
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete category.');
    }
  };

  return (
    <AuthGuard requiredRole="admin">
      <DashboardLayout>
        <div className="space-y-5 slide-in max-w-4xl">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-white">Ticket Categories</h2>
              <p className="text-sm text-slate-500 mt-0.5">{categories.length} categories (live Neon DB)</p>
            </div>
            <button
              id="add-category-btn"
              onClick={openCreate}
              className="flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Category
            </button>
          </div>

          {error && (
            <div className="px-3 py-2.5 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="bg-[#13181f] border border-white/[0.07] rounded-xl overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center py-14 text-slate-500 text-sm">
                <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading categories...
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/[0.07]">
                    <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Category</th>
                    <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Team</th>
                    <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Est. SLA</th>
                    <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat.id} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center">
                            <Tag className="w-3.5 h-3.5 text-sky-400" />
                          </div>
                          <div>
                            <p className="font-medium text-white">{cat.name}</p>
                            {cat.description && <p className="text-xs text-slate-500">{cat.description}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">
                          {SERVICE_LABEL[cat.service_type] ?? cat.service_type}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs text-slate-400">{cat.estimated_turnaround_hours}h</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <button onClick={() => openEdit(cat)} className="text-xs text-sky-400 hover:text-sky-300">Edit</button>
                          <button onClick={() => handleDelete(cat)} className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1">
                            <Trash2 className="w-3 h-3" /> Delete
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

        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
            <form onSubmit={handleSave} className="w-full max-w-md bg-[#13181f] border border-white/10 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">{editing ? 'Edit Category' : 'Add Category'}</h3>
                <button type="button" onClick={() => setModalOpen(false)} className="text-slate-500 hover:text-white"><X className="w-4 h-4" /></button>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Description</label>
                <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Team</label>
                  <select value={form.service_type} onChange={(e) => setForm({ ...form, service_type: e.target.value as 'it' | 'uiux' | 'dkv' })} className="w-full h-10 px-3 bg-[#1a2029] border border-white/10 rounded-lg text-sm text-white">
                    <option value="it">IT Support</option>
                    <option value="uiux">UI / UX</option>
                    <option value="dkv">DKV (Design)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Turnaround (hours)</label>
                  <input type="number" min={1} max={720} value={form.estimated_turnaround_hours} onChange={(e) => setForm({ ...form, estimated_turnaround_hours: e.target.value })} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg bg-white/5 text-sm text-slate-300">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-sm font-semibold text-white disabled:opacity-60">
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        )}
      </DashboardLayout>
    </AuthGuard>
  );
}

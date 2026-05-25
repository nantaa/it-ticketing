'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthGuard } from '@/components/layout/auth-guard';
import { FileUpload, AttachedFile } from '@/components/ui/file-upload';
import { api } from '@/lib/api';
import { Category, Ticket, TicketPriority } from '@/lib/types';
import { PRIORITY_CONFIG } from '@/lib/utils';
import { ArrowLeft, Loader2, Globe, Info } from 'lucide-react';
import Link from 'next/link';

export default function NewTicketPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: '',
    description: '',
    category_id: '',
    priority: 'medium' as TicketPriority,
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [attachments, setAttachments] = useState<AttachedFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const priorities: TicketPriority[] = ['low', 'medium', 'high', 'critical'];
  const hasErrors = attachments.some((f) => f.status === 'error');
  const pendingCount = attachments.filter((f) => f.status === 'pending').length;

  useEffect(() => {
    api.admin.categories.list()
      .then((data) => setCategories((data as { data: Category[] }).data ?? (data as Category[])))
      .catch(() => { /* fail silently */ });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasErrors) {
      setError('Please remove files with errors before submitting.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const created = await api.tickets.create({
        title: form.title,
        description: form.description,
        category_id: form.category_id ? Number(form.category_id) : null,
        priority: form.priority,
      }) as Ticket;

      // Upload attachments if any
      const readyFiles = attachments.filter((f) => f.status === 'pending' && f.file);
      if (readyFiles.length > 0) {
        await api.attachments.upload(created.id, readyFiles.map((f) => f.file!));
      }

      router.push('/dashboard/tickets');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create ticket.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthGuard requiredRole="agent">
      <DashboardLayout>
        <div className="max-w-2xl mx-auto slide-in">
          <Link
            href="/dashboard/tickets"
            className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-white transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Tickets
          </Link>

          <div className="bg-[#13181f] border border-white/[0.07] rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-500/20 flex items-center justify-center">
                <Globe className="w-4 h-4 text-sky-400" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">Create New Ticket</h2>
                <p className="text-xs text-slate-500">Describe your issue and attach relevant files</p>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 px-3 py-2.5 mb-4 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-400">
                <Info className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            <form id="new-ticket-form" onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="ticket-title" className="text-xs font-medium text-slate-400">
                  Title <span className="text-red-400">*</span>
                </label>
                <input
                  id="ticket-title"
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                  placeholder="Brief description of the issue..."
                  className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500/60"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="ticket-category" className="text-xs font-medium text-slate-400">Category</label>
                  <select
                    id="ticket-category"
                    value={form.category_id}
                    onChange={(e) => {
                      const cat = categories.find((c) => c.id === Number(e.target.value));
                      setForm({ ...form, category_id: e.target.value, priority: cat?.default_priority ?? 'medium' });
                    }}
                    className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-slate-300 focus:outline-none focus:ring-1 focus:ring-sky-500/60"
                  >
                    <option value="">Select category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-400">Priority</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {priorities.map((p) => {
                      const cfg = PRIORITY_CONFIG[p];
                      const active = form.priority === p;
                      return (
                        <button
                          key={p}
                          type="button"
                          id={`priority-${p}`}
                          onClick={() => setForm({ ...form, priority: p })}
                          className={`h-9 rounded-lg text-xs font-medium border transition-all ${
                            active ? `${cfg.bg} ${cfg.color}` : 'border-white/5 text-slate-600 hover:text-slate-400'
                          }`}
                        >
                          {cfg.icon} {cfg.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ticket-description" className="text-xs font-medium text-slate-400">
                  Description <span className="text-red-400">*</span>
                </label>
                <textarea
                  id="ticket-description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  required
                  rows={5}
                  placeholder="Describe the issue in detail..."
                  className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-slate-600 resize-none focus:outline-none focus:ring-1 focus:ring-sky-500/60"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-400">
                  Attachments
                  <span className="ml-1.5 text-slate-600 font-normal">(optional · max 5 files · 10 MB each)</span>
                </label>
                {pendingCount > 0 && (
                  <span className="text-[10px] text-sky-400 font-medium">
                    {pendingCount} file{pendingCount > 1 ? 's' : ''} ready to attach
                  </span>
                )}
                <FileUpload onChange={setAttachments} maxFiles={5} maxSizeMB={10} />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/[0.06]">
                <Link
                  href="/dashboard/tickets"
                  className="h-10 px-4 text-sm text-slate-400 hover:text-white border border-white/10 rounded-lg flex items-center transition-colors"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  id="submit-ticket-btn"
                  disabled={loading || hasErrors}
                  className="h-10 px-6 bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium rounded-lg disabled:opacity-60 transition-colors flex items-center gap-2"
                >
                  {loading ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</>
                  ) : (
                    `Submit Ticket${pendingCount > 0 ? ` (+ ${pendingCount} file${pendingCount > 1 ? 's' : ''})` : ''}`
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </DashboardLayout>
    </AuthGuard>
  );
}

'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Zap, ArrowLeft, Loader2, Info } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { Category, Ticket, TicketPriority } from '@/lib/types';
import { PRIORITY_CONFIG } from '@/lib/utils';
import { FileUpload, AttachedFile } from '@/components/ui/file-upload';

export default function PortalNewTicketPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [form, setForm] = useState({ title: '', description: '', category_id: '', priority: 'medium' as TicketPriority });
  const [categories, setCategories] = useState<Category[]>([]);
  const [attachments, setAttachments] = useState<AttachedFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const hasErrors = attachments.some((f) => f.status === 'error');
  const pendingCount = attachments.filter((f) => f.status === 'pending').length;

  useEffect(() => {
    if (!isAuthenticated) { router.replace('/login'); return; }
    api.admin.categories.list()
      .then((data) => setCategories((data as { data: Category[] }).data ?? (data as Category[])))
      .catch(() => { /* fail silently */ });
  }, [isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasErrors) return;
    setError('');
    setLoading(true);
    try {
      const created = await api.tickets.create({
        title: form.title,
        description: form.description,
        category_id: form.category_id ? Number(form.category_id) : null,
        priority: form.priority,
      }) as Ticket;

      const readyFiles = attachments.filter((f) => f.status === 'pending' && f.file);
      if (readyFiles.length > 0) {
        await api.attachments.upload(created.id, readyFiles.map((f) => f.file!));
      }

      router.push('/portal');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to submit ticket. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-[#0d1117] text-white">
      <header className="border-b border-white/[0.07] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-sm font-bold text-white">Delta IT Helpdesk</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">{user?.name}</span>
          <Link href="/portal" className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-white transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            My Tickets
          </Link>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-6 py-8">
        <h1 className="text-xl font-bold text-white mb-1">Submit a Support Request</h1>
        <p className="text-sm text-slate-500 mb-6">Describe your issue and our IT team will get back to you.</p>

        <div className="bg-[#13181f] border border-white/[0.07] rounded-2xl p-6">
          {error && (
            <div className="flex items-center gap-2 px-3 py-2.5 mb-4 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-400">
              <Info className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="portal-title" className="text-xs font-medium text-slate-400">Subject <span className="text-red-400">*</span></label>
              <input
                id="portal-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
                placeholder="Brief description of the issue..."
                className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500/60"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="portal-category" className="text-xs font-medium text-slate-400">Category</label>
              <select
                id="portal-category"
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-slate-300 focus:outline-none focus:ring-1 focus:ring-sky-500/60"
              >
                <option value="">Select a category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Priority</label>
              <div className="grid grid-cols-4 gap-2">
                {(['low', 'medium', 'high', 'critical'] as TicketPriority[]).map((p) => {
                  const cfg = PRIORITY_CONFIG[p];
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setForm({ ...form, priority: p })}
                      className={`h-9 rounded-lg text-xs font-medium border transition-all ${
                        form.priority === p ? `${cfg.bg} ${cfg.color}` : 'border-white/5 text-slate-600 hover:text-slate-400'
                      }`}
                    >
                      {cfg.icon} {cfg.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="portal-description" className="text-xs font-medium text-slate-400">Description <span className="text-red-400">*</span></label>
              <textarea
                id="portal-description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                required
                rows={5}
                placeholder="Please describe the problem in detail..."
                className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-slate-600 resize-none focus:outline-none focus:ring-1 focus:ring-sky-500/60"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-400">
                Attachments
                <span className="ml-1.5 text-slate-600 font-normal">(optional · max 5 files · 10 MB each)</span>
              </label>
              <FileUpload onChange={setAttachments} maxFiles={5} maxSizeMB={10} />
            </div>

            <button
              type="submit"
              disabled={loading || hasErrors}
              className="w-full h-10 bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium rounded-lg disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
            >
              {loading
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</>
                : `Submit Request${pendingCount > 0 ? ` (+ ${pendingCount} file${pendingCount > 1 ? 's' : ''})` : ''}`
              }
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

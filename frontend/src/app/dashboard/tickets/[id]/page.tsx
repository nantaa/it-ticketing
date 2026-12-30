'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, CheckCircle2, ExternalLink, Loader2 } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthGuard } from '@/components/layout/auth-guard';
import { BriefSummaryCard } from '@/components/tickets/brief-summary-card';
import { ConversationThread } from '@/components/tickets/conversation-thread';
import { ReplyBox } from '@/components/tickets/reply-box';
import { PriorityBadge, TicketStatusBadge } from '@/components/ui/badges';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { formatDateTime, PRIORITY_CONFIG, STATUS_CONFIG } from '@/lib/utils';
import type { Ticket, TicketMessage, TicketPriority, TicketStatus, User } from '@/lib/types';

interface Props {
  params: Promise<{ id: string }>;
}

const ALL_STATUSES: TicketStatus[] = [
  'open',
  'queued',
  'in_progress',
  'waiting_info',
  'in_review',
  'resolved',
  'closed',
];

const ALL_PRIORITIES: TicketPriority[] = ['low', 'medium', 'high', 'critical'];

export default function TicketDetailPage({ params }: Props) {
  const { id } = use(params);
  const ticketId = Number(id);
  const { user: currentUser } = useAuthStore();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [status, setStatus] = useState<TicketStatus>('open');
  const [statusNote, setStatusNote] = useState('');
  const [deliverableUrl, setDeliverableUrl] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('medium');
  const [overrideReason, setOverrideReason] = useState('');
  const [agentId, setAgentId] = useState('');

  const loadTicket = useCallback(async () => {
    try {
      const [ticketData, msgData, agentsData] = await Promise.all([
        api.tickets.get(ticketId) as Promise<Ticket>,
        api.messages.list(ticketId) as Promise<{ data: TicketMessage[] }>,
        api.admin.users.list({ role: 'agent' }) as Promise<{ data: User[] }>,
      ]);
      setTicket(ticketData);
      setMessages(msgData.data ?? []);
      setAgents(agentsData.data ?? []);
      setStatus(ticketData.status);
      setDeliverableUrl((ticketData as Ticket & { deliverable_url?: string | null }).deliverable_url ?? '');
      setPriority(ticketData.priority);
      setAgentId(String(ticketData.assigned_agent_id ?? ''));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Gagal memuat tiket.');
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  const handleSend = async (body: string, isInternal: boolean) => {
    const msg = (await api.messages.send(ticketId, body, isInternal)) as TicketMessage;
    setMessages((prev) => [...prev, msg]);
  };

  const handleSave = async () => {
    if (!ticket) return;
    setError('');
    setSaved(false);
    setSaving(true);
    try {
      const trimmedNote = statusNote.trim();
      const trimmedUrl = deliverableUrl.trim();
      const prevUrl = ((ticket as Ticket & { deliverable_url?: string | null }).deliverable_url ?? '').trim();
      if (status !== ticket.status || trimmedNote || trimmedUrl !== prevUrl) {
        const sRes = await fetch(`/api/tickets/${ticketId}/status`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status,
            ...(trimmedNote ? { note: trimmedNote } : {}),
            ...(trimmedUrl !== prevUrl ? { deliverable_url: trimmedUrl } : {}),
          }),
        });
        const sBody = await sRes.json().catch(() => ({}));
        if (!sRes.ok) throw new Error(sBody.message ?? 'Gagal memperbarui status.');
        setStatusNote('');
      }
      if (priority !== ticket.priority) {
        if (overrideReason.trim().length < 5) {
          throw new Error('Alasan override prioritas wajib diisi (minimal 5 karakter).');
        }
        const res = await fetch(`/api/tickets/${ticketId}/reorder`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ priority, reason: overrideReason.trim() }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.message ?? 'Gagal mengubah prioritas.');
        setOverrideReason('');
      }
      const nextAgentId = agentId ? Number(agentId) : null;
      if (nextAgentId && nextAgentId !== (ticket.assigned_agent_id ?? null)) {
        await api.tickets.assign(ticketId, nextAgentId);
      }
      await loadTicket();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan perubahan.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full h-9 px-3 bg-white border border-[#DCE1E7] rounded-md text-xs text-[#111827] focus:outline-none focus:border-[#0F3D6E]';

  return (
    <AuthGuard requiredRole="agent">
      <DashboardLayout>
        <div className="space-y-6 slide-in">
          <Link
            href="/dashboard/tickets"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563] hover:text-[#111827]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke daftar tiket
          </Link>

          {loading ? (
            <div className="flex items-center justify-center py-20 text-sm text-[#6B7280]">
              <Loader2 className="w-4 h-4 animate-spin mr-2" /> Memuat tiket...
            </div>
          ) : !ticket ? (
            <div className="bg-white border border-[#DCE1E7] rounded-lg p-12 text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-[#B91C1C] mx-auto" />
              <p className="text-sm font-medium text-[#111827]">{error || 'Tiket tidak ditemukan.'}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left: Brief + Conversation */}
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-white border border-[#DCE1E7] rounded-lg p-6 space-y-4">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B7280] tabular">
                    <span className="font-semibold text-[#0F3D6E]">{ticket.ticket_number}</span>
                    <span className="uppercase">{ticket.service_type}</span>
                    {ticket.queue_number && <span className="font-semibold text-[#0F3D6E]">Antrean #{ticket.queue_number}</span>}
                    <span suppressHydrationWarning>{formatDateTime(ticket.created_at)}</span>
                  </div>
                  <h1 className="text-xl font-bold text-[#111827]">{ticket.title}</h1>
                  <div className="flex flex-wrap gap-2">
                    <PriorityBadge priority={ticket.priority} />
                    <TicketStatusBadge status={ticket.status} />
                  </div>
                  {(ticket as Ticket & { deliverable_url?: string | null }).deliverable_url && (
                    <a
                      href={(ticket as Ticket & { deliverable_url?: string | null }).deliverable_url!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-sm text-[#065F46] hover:bg-[#D1FAE5] transition-colors"
                    >
                      <span className="font-semibold">Hasil Desain / Deliverable (Google Drive)</span>
                      <ExternalLink className="w-4 h-4 flex-shrink-0" />
                    </a>
                  )}
                  <div className="pt-4 border-t border-[#EFF2F5]">
                    <BriefSummaryCard
                      title={ticket.title}
                      description={ticket.description}
                      attachments={(ticket as Ticket & { attachments?: Array<{ id: number; fieldKey?: string; originalName?: string; blobUrl?: string }> }).attachments ?? []}
                      briefAnswers={(ticket as Ticket & { brief?: { answersJson?: Record<string, unknown> } | null }).brief?.answersJson ?? null}
                    />
                  </div>
                </div>

                <div className="bg-white border border-[#DCE1E7] rounded-lg p-6 space-y-6">
                  <h2 className="text-sm font-semibold text-[#111827]">Percakapan &amp; catatan internal</h2>
                  {(() => {
                    const threadMessages = messages.filter(
                      (m, idx) => !(idx === 0 && m.body.trim() === ticket.description.trim())
                    );
                    return threadMessages.length === 0 ? (
                      <p className="text-xs text-[#6B7280]">Belum ada balasan.</p>
                    ) : (
                      <ConversationThread messages={threadMessages} currentUserId={currentUser?.id ?? 0} />
                    );
                  })()}
                  <div className="pt-4 border-t border-[#EFF2F5]">
                    <ReplyBox ticketId={ticketId} allowInternal onSend={handleSend} />
                  </div>
                </div>
              </div>

              {/* Right: Controls */}
              <div className="space-y-4">
                <div className="bg-white border border-[#DCE1E7] rounded-lg p-5 space-y-4">
                  <h2 className="text-sm font-semibold text-[#111827]">Kelola tiket</h2>

                  {error && (
                    <div className="p-2.5 bg-[#FEF2F2] border border-[#FCA5A5] rounded-md text-xs text-[#B91C1C]">
                      {error}
                    </div>
                  )}
                  {saved && (
                    <div className="p-2.5 bg-[#ECFDF5] border border-[#A7F3D0] rounded-md text-xs text-[#047857] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Perubahan disimpan.
                    </div>
                  )}

                  <div>
                    <label className="block text-xs text-[#4B5563] mb-1">Status</label>
                    <select value={status} onChange={(e) => setStatus(e.target.value as TicketStatus)} className={inputClass}>
                      {ALL_STATUSES.map((s) => (
                        <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-[#4B5563]">
                      Keterangan / komentar status (opsional)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'Tertunda karena antrean tinggi',
                        'Menunggu logo / data klien',
                        'Sedang revisi desain',
                      ].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setStatusNote(preset)}
                          className="px-2 py-1 rounded bg-[#F1F5F9] hover:bg-[#EAF1F8] text-[10px] font-medium text-[#334155] hover:text-[#0F3D6E] transition-colors"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={2}
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Contoh: Tertunda sampai besok pagi..."
                      className="w-full px-3 py-2 bg-white border border-[#DCE1E7] rounded-md text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F3D6E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#4B5563] mb-1">Prioritas</label>
                    <select value={priority} onChange={(e) => setPriority(e.target.value as TicketPriority)} className={inputClass}>
                      {ALL_PRIORITIES.map((p) => (
                        <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>
                      ))}
                    </select>
                  </div>

                  {priority !== ticket.priority && (
                    <div>
                      <label className="block text-xs text-[#92400E] font-medium mb-1">Alasan override prioritas *</label>
                      <input
                        type="text"
                        value={overrideReason}
                        onChange={(e) => setOverrideReason(e.target.value)}
                        placeholder="Contoh: Instruksi direktur"
                        className={inputClass}
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs text-[#4B5563] mb-1">
                      Link hasil Google Drive {ticket.service_type === 'dkv' ? '(DKV deliverable)' : '(opsional)'}
                    </label>
                    <input
                      type="url"
                      value={deliverableUrl}
                      onChange={(e) => setDeliverableUrl(e.target.value)}
                      placeholder="https://drive.google.com/..."
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#4B5563] mb-1">Penanggung Jawab</label>
                    <select value={agentId} onChange={(e) => setAgentId(e.target.value)} className={inputClass}>
                      <option value="">Belum ditugaskan</option>
                      {agents.map((a) => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="w-full h-9 rounded-md bg-[#0F3D6E] hover:bg-[#0B2E54] text-xs font-semibold text-white disabled:opacity-60 transition-colors"
                  >
                    {saving ? 'Menyimpan...' : 'Simpan perubahan'}
                  </button>
                </div>

                <div className="bg-white border border-[#DCE1E7] rounded-lg p-5 space-y-2 text-xs">
                  <h3 className="font-semibold text-[#111827] mb-2">Info pemohon</h3>
                  <p><span className="text-[#6B7280]">Nama:</span> {ticket.user?.name ?? '-'}</p>
                  <p><span className="text-[#6B7280]">Email:</span> {ticket.user?.email ?? '-'}</p>
                  <p><span className="text-[#6B7280]">Departemen:</span> {ticket.department?.name ?? '-'}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </DashboardLayout>
    </AuthGuard>
  );
}

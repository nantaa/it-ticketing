'use client';
import { use, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthGuard } from '@/components/layout/auth-guard';
import { ConversationThread } from '@/components/tickets/conversation-thread';
import { ReplyBox } from '@/components/tickets/reply-box';
import { TicketStatusBadge, PriorityBadge } from '@/components/ui/badges';
import { SlaCountdown } from '@/components/ui/sla-countdown';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { Ticket, TicketMessage, TicketStatus, TicketPriority, User } from '@/lib/types';
import { formatDateTime } from '@/lib/utils';
import { ArrowLeft, User as UserIcon, Tag, Clock, Smartphone, Globe, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import Link from 'next/link';

interface Props { params: Promise<{ id: string }> }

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
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [actionStatus, setActionStatus] = useState({ status: '', priority: '', agentId: '' });

  const statuses: TicketStatus[] = ['open', 'in_progress', 'resolved', 'closed'];
  const priorities: TicketPriority[] = ['low', 'medium', 'high', 'critical'];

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
      setActionStatus({
        status: ticketData.status,
        priority: ticketData.priority,
        agentId: String(ticketData.assigned_agent_id ?? ''),
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load ticket');
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => { loadTicket(); }, [loadTicket]);

  const handleSend = async (body: string, isInternal: boolean) => {
    const msg = await api.messages.send(ticketId, body, isInternal) as TicketMessage;
    setMessages((prev) => [...prev, msg]);
  };

  const handleSaveChanges = async () => {
    if (!ticket) return;
    setSaving(true);
    setSaveSuccess(false);
    try {
      const promises: Promise<unknown>[] = [];
      if (actionStatus.status !== ticket.status) {
        promises.push(api.tickets.changeStatus(ticketId, actionStatus.status));
      }
      if (actionStatus.priority !== ticket.priority) {
        promises.push(api.tickets.update(ticketId, { priority: actionStatus.priority }));
      }
      const newAgentId = actionStatus.agentId ? Number(actionStatus.agentId) : null;
      if (newAgentId !== (ticket.assigned_agent_id ?? null)) {
        promises.push(api.tickets.assign(ticketId, newAgentId as number));
      }
      await Promise.all(promises);
      await loadTicket();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AuthGuard requiredRole="agent">
        <DashboardLayout>
          <div className="flex items-center justify-center py-32 text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading ticket...
          </div>
        </DashboardLayout>
      </AuthGuard>
    );
  }

  if (error || !ticket) {
    return (
      <AuthGuard requiredRole="agent">
        <DashboardLayout>
          <div className="flex flex-col items-center justify-center py-32 text-slate-500 gap-3">
            <AlertCircle className="w-10 h-10 text-red-500/50" />
            <p className="text-sm">{error || 'Ticket not found'}</p>
            <Link href="/dashboard/tickets" className="text-xs text-sky-400 hover:text-sky-300">← Back to tickets</Link>
          </div>
        </DashboardLayout>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard requiredRole="agent">
      <DashboardLayout>
        <div className="max-w-5xl mx-auto slide-in">
          <Link href="/dashboard/tickets" className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-white transition-colors mb-5">
            <ArrowLeft className="w-4 h-4" />
            Back to Tickets
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Main Column */}
            <div className="lg:col-span-2 space-y-4">
              {/* Header */}
              <div className="bg-[#13181f] border border-white/[0.07] rounded-xl p-5">
                <div className="flex items-start gap-3 mb-3">
                  {ticket.source === 'whatsapp'
                    ? <Smartphone className="w-4 h-4 text-emerald-500 mt-1 flex-shrink-0" />
                    : <Globe className="w-4 h-4 text-sky-500 mt-1 flex-shrink-0" />}
                  <div>
                    <h2 className="text-lg font-semibold text-white">{ticket.title}</h2>
                    <p className="text-xs font-mono text-slate-500 mt-0.5">{ticket.ticket_number}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <TicketStatusBadge status={ticket.status} />
                  <PriorityBadge priority={ticket.priority} />
                  {ticket.category && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-white/5 border border-white/10 text-slate-400">
                      <Tag className="w-2.5 h-2.5" />
                      {ticket.category.name}
                    </span>
                  )}
                </div>
              </div>

              {/* Conversation */}
              <div className="bg-[#13181f] border border-white/[0.07] rounded-xl p-5">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Conversation</h3>
                <ConversationThread messages={messages} currentUserId={currentUser?.id ?? 0} />
              </div>

              {/* Reply Box */}
              <div className="bg-[#13181f] border border-white/[0.07] rounded-xl p-5">
                <ReplyBox ticketId={ticket.id} onSend={handleSend} />
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              {/* Actions */}
              <div className="bg-[#13181f] border border-white/[0.07] rounded-xl p-4 space-y-4">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</h3>

                <div className="space-y-1.5">
                  <label className="text-xs text-slate-500">Status</label>
                  <select
                    id="ticket-status-select"
                    value={actionStatus.status}
                    onChange={(e) => setActionStatus((s) => ({ ...s, status: e.target.value }))}
                    className="w-full h-9 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-slate-300 focus:outline-none focus:ring-1 focus:ring-sky-500/50"
                  >
                    {statuses.map((s) => (
                      <option key={s} value={s}>{s.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-slate-500">Priority</label>
                  <select
                    id="ticket-priority-select"
                    value={actionStatus.priority}
                    onChange={(e) => setActionStatus((s) => ({ ...s, priority: e.target.value }))}
                    className="w-full h-9 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-slate-300 focus:outline-none focus:ring-1 focus:ring-sky-500/50"
                  >
                    {priorities.map((p) => (
                      <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-slate-500">Assign To</label>
                  <select
                    id="ticket-assign-select"
                    value={actionStatus.agentId}
                    onChange={(e) => setActionStatus((s) => ({ ...s, agentId: e.target.value }))}
                    className="w-full h-9 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-slate-300 focus:outline-none focus:ring-1 focus:ring-sky-500/50"
                  >
                    <option value="">Unassigned</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>

                {saveSuccess && (
                  <div className="flex items-center gap-2 text-xs text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Saved successfully
                  </div>
                )}

                <button
                  id="save-ticket-btn"
                  onClick={handleSaveChanges}
                  disabled={saving}
                  className="w-full h-9 bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {saving ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...</> : 'Save Changes'}
                </button>
              </div>

              {/* Details */}
              <div className="bg-[#13181f] border border-white/[0.07] rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Details</h3>

                <Detail icon={UserIcon} label="Submitted by">
                  <div className="flex items-center gap-1.5">
                    <div className="w-4 h-4 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-[8px] font-bold text-white">
                      {ticket.user?.name.charAt(0)}
                    </div>
                    <span className="text-xs text-slate-300">{ticket.user?.name}</span>
                  </div>
                </Detail>

                {ticket.wa_phone && (
                  <Detail icon={Smartphone} label="WhatsApp">
                    <span className="text-xs text-emerald-400 font-mono">{ticket.wa_phone}</span>
                  </Detail>
                )}

                <Detail icon={Clock} label="Created">
                  <span className="text-xs text-slate-400" suppressHydrationWarning>{formatDateTime(ticket.created_at)}</span>
                </Detail>

                {ticket.resolved_at && (
                  <Detail icon={Clock} label="Resolved">
                    <span className="text-xs text-slate-400" suppressHydrationWarning>{formatDateTime(ticket.resolved_at)}</span>
                  </Detail>
                )}

                <Detail icon={Clock} label="SLA">
                  <SlaCountdown deadline={ticket.sla_deadline} status={ticket.status} />
                </Detail>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </AuthGuard>
  );
}

function Detail({ icon: Icon, label, children }: { icon: React.ElementType; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="w-3.5 h-3.5 text-slate-600 mt-0.5 flex-shrink-0" />
      <div>
        <p className="text-[10px] text-slate-600">{label}</p>
        <div className="mt-0.5">{children}</div>
      </div>
    </div>
  );
}

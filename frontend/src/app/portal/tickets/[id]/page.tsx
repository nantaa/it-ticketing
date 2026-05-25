'use client';
import { use, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Zap, ArrowLeft, Smartphone, Globe, Tag, Loader2, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { Ticket, TicketMessage, PaginatedResponse } from '@/lib/types';
import { TicketStatusBadge, PriorityBadge } from '@/components/ui/badges';
import { ConversationThread } from '@/components/tickets/conversation-thread';
import { ReplyBox } from '@/components/tickets/reply-box';
import { formatDateTime } from '@/lib/utils';

interface Props { params: Promise<{ id: string }> }

export default function PortalTicketDetailPage({ params }: Props) {
  const { id } = use(params);
  const ticketId = Number(id);
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [ticketData, msgData] = await Promise.all([
        api.tickets.get(ticketId) as Promise<Ticket>,
        api.messages.list(ticketId) as Promise<PaginatedResponse<TicketMessage>>,
      ]);
      setTicket(ticketData);
      setMessages(msgData.data ?? []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load ticket');
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    if (!isAuthenticated) { router.replace('/login'); return; }
    load();
  }, [isAuthenticated, router, load]);

  const handleSend = async (body: string, isInternal: boolean) => {
    const msg = await api.messages.send(ticketId, body, isInternal) as TicketMessage;
    setMessages((prev) => [...prev, msg]);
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

      <main className="max-w-3xl mx-auto px-6 py-8 space-y-5">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading...
          </div>
        ) : error || !ticket ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-500">
            <AlertCircle className="w-10 h-10 text-red-500/50" />
            <p className="text-sm">{error || 'Ticket not found'}</p>
            <Link href="/portal" className="text-xs text-sky-400 hover:text-sky-300">← Back to my tickets</Link>
          </div>
        ) : (
          <>
            {/* Ticket Header */}
            <div className="bg-[#13181f] border border-white/[0.07] rounded-xl p-5">
              <div className="flex items-start gap-3 mb-3">
                {ticket.source === 'whatsapp'
                  ? <Smartphone className="w-4 h-4 text-emerald-500 mt-1 flex-shrink-0" />
                  : <Globe className="w-4 h-4 text-sky-500 mt-1 flex-shrink-0" />}
                <div className="flex-1">
                  <h1 className="text-lg font-semibold text-white">{ticket.title}</h1>
                  <p className="text-xs font-mono text-slate-500 mt-0.5">{ticket.ticket_number}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mb-4">
                <TicketStatusBadge status={ticket.status} />
                <PriorityBadge priority={ticket.priority} />
                {ticket.category && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-white/5 border border-white/10 text-slate-400">
                    <Tag className="w-2.5 h-2.5" />{ticket.category.name}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs text-slate-500">
                <div>
                  <span className="text-slate-600">Created: </span>
                  <span suppressHydrationWarning>{formatDateTime(ticket.created_at)}</span>
                </div>
                <div>
                  <span className="text-slate-600">Assigned to: </span>
                  <span className="text-slate-300">{ticket.assigned_agent?.name ?? 'Pending assignment'}</span>
                </div>
              </div>
            </div>

            {/* Conversation — only public messages shown to user */}
            <div className="bg-[#13181f] border border-white/[0.07] rounded-xl p-5">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Conversation</h3>
              <ConversationThread
                messages={messages.filter((m) => !m.is_internal)}
                currentUserId={user?.id ?? 0}
              />
            </div>

            {/* Reply — only if ticket is still open */}
            {(ticket.status === 'open' || ticket.status === 'in_progress') && (
              <div className="bg-[#13181f] border border-white/[0.07] rounded-xl p-5">
                <ReplyBox ticketId={ticket.id} onSend={handleSend} />
              </div>
            )}

            {(ticket.status === 'resolved' || ticket.status === 'closed') && (
              <div className="px-4 py-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-sm text-emerald-400 text-center">
                This ticket has been {ticket.status}. Thank you for your patience!
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

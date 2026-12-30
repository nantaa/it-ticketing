'use client';

import { use, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, ExternalLink, Loader2 } from 'lucide-react';
import { PortalShell } from '@/components/layout/portal-shell';
import { BriefSummaryCard } from '@/components/tickets/brief-summary-card';
import { ConversationThread } from '@/components/tickets/conversation-thread';
import { ReplyBox } from '@/components/tickets/reply-box';
import { PriorityBadge, TicketStatusBadge } from '@/components/ui/badges';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { formatDateTime } from '@/lib/utils';
import type { PaginatedResponse, Ticket, TicketMessage } from '@/lib/types';

interface Props {
  params: Promise<{ id: string }>;
}

const SERVICE_LABEL: Record<string, string> = {
  it: 'IT Support',
  uiux: 'UI / UX',
  dkv: 'DKV (Design)',
};

export default function PortalTicketDetailPage({ params }: Props) {
  const { id } = use(params);
  const ticketId = Number(id);
  const router = useRouter();
  const { isAuthenticated, user, _hasHydrated } = useAuthStore();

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
      setError(e instanceof Error ? e.message : 'Gagal memuat tiket.');
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    if (!_hasHydrated) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    load();
  }, [_hasHydrated, isAuthenticated, router, load]);

  const handleSend = async (body: string) => {
    const msg = (await api.messages.send(ticketId, body, false)) as TicketMessage;
    setMessages((prev) => [...prev, msg]);
  };

  if (!_hasHydrated || !isAuthenticated) return null;

  return (
    <PortalShell>
      <div className="max-w-3xl mx-auto space-y-6">
        <Link
          href="/portal"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563] hover:text-[#111827]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke tiket saya
        </Link>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-sm text-[#6B7280]">
            <Loader2 className="w-4 h-4 animate-spin mr-2" /> Memuat detail tiket...
          </div>
        ) : error || !ticket ? (
          <div className="bg-white border border-[#DCE1E7] rounded-lg p-12 text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-[#B91C1C] mx-auto" />
            <p className="text-sm font-medium text-[#111827]">{error || 'Tiket tidak ditemukan.'}</p>
          </div>
        ) : (
          <>
            <div className="bg-white border border-[#DCE1E7] rounded-lg p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B7280] tabular">
                <span className="font-semibold text-[#0F3D6E]">{ticket.ticket_number}</span>
                <span>{SERVICE_LABEL[ticket.service_type] ?? ticket.service_type}</span>
                {ticket.queue_number && (
                  <span className="font-semibold text-[#0F3D6E]">Antrean #{ticket.queue_number}</span>
                )}
                <span suppressHydrationWarning>{formatDateTime(ticket.created_at)}</span>
              </div>

              <h1 className="text-xl font-bold text-[#111827]">{ticket.title}</h1>

              <div className="flex flex-wrap items-center gap-2">
                <PriorityBadge priority={ticket.priority} />
                <TicketStatusBadge status={ticket.status} />
                {ticket.category?.name && (
                  <span className="text-xs text-[#4B5563] pl-2 border-l border-[#DCE1E7]">
                    {ticket.category.name}
                  </span>
                )}
              </div>

              {(ticket as Ticket & { deliverable_url?: string | null }).deliverable_url && (
                <a
                  href={(ticket as Ticket & { deliverable_url?: string | null }).deliverable_url!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-sm text-[#065F46] hover:bg-[#D1FAE5] transition-colors"
                >
                  <span className="font-semibold">Buka Hasil Desain di Google Drive</span>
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
              <h2 className="text-sm font-semibold text-[#111827]">Percakapan</h2>
              {(() => {
                const threadMessages = messages.filter(
                  (m, idx) => !(idx === 0 && m.body.trim() === ticket.description.trim())
                );
                return threadMessages.length === 0 ? (
                  <p className="text-xs text-[#6B7280]">Belum ada balasan.</p>
                ) : (
                  <ConversationThread messages={threadMessages} currentUserId={user?.id ?? 0} />
                );
              })()}
              <div className="pt-4 border-t border-[#EFF2F5]">
                <ReplyBox ticketId={ticketId} allowInternal={false} onSend={handleSend} />
              </div>
            </div>
          </>
        )}
      </div>
    </PortalShell>
  );
}

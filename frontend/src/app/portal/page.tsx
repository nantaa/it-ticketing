'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Plus } from 'lucide-react';
import { PortalShell } from '@/components/layout/portal-shell';
import { TicketStatusBadge, PriorityBadge } from '@/components/ui/badges';
import { timeAgo } from '@/lib/utils';
import { useAuthStore } from '@/lib/store';
import { api } from '@/lib/api';
import type { PaginatedResponse, Ticket as TicketType } from '@/lib/types';

const SERVICE_LABEL: Record<string, string> = {
  it: 'IT Support',
  uiux: 'UI / UX',
  dkv: 'DKV',
};

export default function PortalPage() {
  const { user, isAuthenticated, _hasHydrated } = useAuthStore();
  const router = useRouter();
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!_hasHydrated) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (user?.role === 'agent' || user?.role === 'admin') {
      router.replace('/dashboard');
      return;
    }
    api.tickets
      .list()
      .then((data) => setTickets((data as PaginatedResponse<TicketType>).data ?? []))
      .catch(() => setTickets([]))
      .finally(() => setLoading(false));
  }, [_hasHydrated, isAuthenticated, user, router]);

  if (!_hasHydrated || !isAuthenticated || !user) return null;

  const activeCount = tickets.filter((t) => !['resolved', 'closed'].includes(t.status)).length;
  const doneCount = tickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length;

  return (
    <PortalShell>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-5 border-b border-[#DCE1E7]">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Tiket saya</h1>
            <p className="text-sm text-[#4B5563] mt-1 tabular">
              {tickets.length} total, {activeCount} diproses, {doneCount} selesai.
            </p>
          </div>
          <Link
            href="/portal/tickets/new"
            className="inline-flex items-center justify-center gap-1.5 h-10 px-4 bg-[#0F3D6E] hover:bg-[#0B2E54] text-white text-sm font-semibold rounded-md transition-colors"
          >
            <Plus className="w-4 h-4" />
            Ajukan layanan
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-[#6B7280] text-sm">
            <Loader2 className="w-4 h-4 animate-spin mr-2" /> Memuat tiket...
          </div>
        ) : tickets.length === 0 ? (
          <div className="bg-white border border-[#DCE1E7] rounded-lg p-12 text-center">
            <p className="text-base font-semibold text-[#111827]">Belum ada permintaan</p>
            <p className="text-sm text-[#6B7280] mt-1 max-w-md mx-auto">
              Ajukan layanan IT Support, UI/UX, atau DKV (flyer K3, Zoom background, banner).
            </p>
            <div className="mt-5">
              <Link
                href="/portal/tickets/new"
                className="inline-flex items-center gap-1.5 h-10 px-5 bg-[#0F3D6E] hover:bg-[#0B2E54] text-white text-sm font-semibold rounded-md"
              >
                Buat permintaan pertama
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-[#DCE1E7] rounded-lg divide-y divide-[#EFF2F5]">
            {tickets.map((ticket) => (
              <Link
                key={ticket.id}
                href={`/portal/tickets/${ticket.id}`}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 hover:bg-[#F6F7F9] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-3 text-xs text-[#6B7280] tabular mb-0.5">
                    <span className="font-semibold text-[#0F3D6E]">{ticket.ticket_number}</span>
                    <span>{SERVICE_LABEL[ticket.service_type] ?? ticket.service_type}</span>
                    {ticket.queue_number && <span>Antrean #{ticket.queue_number}</span>}
                    <span>{timeAgo(ticket.created_at)}</span>
                  </div>
                  <p className="text-sm font-semibold text-[#111827] truncate">{ticket.title}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <PriorityBadge priority={ticket.priority} />
                  <TicketStatusBadge status={ticket.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </PortalShell>
  );
}

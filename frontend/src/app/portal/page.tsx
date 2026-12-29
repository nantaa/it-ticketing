'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Clock, ListOrdered, Loader2, Plus, Ticket } from 'lucide-react';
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
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Tiket Saya</h1>
            <p className="text-sm text-slate-600 mt-1">
              Pantau status, urutan antrean, dan estimasi pengerjaan permintaan Anda.
            </p>
          </div>
          <Link
            href="/portal/tickets/new"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Ajukan Layanan Baru
          </Link>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Ticket className="w-4 h-4 text-sky-600" /> Total
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-1">{tickets.length}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Clock className="w-4 h-4 text-amber-600" /> Diproses
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-1">{activeCount}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Selesai
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-1">{doneCount}</p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-500 text-sm">
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> Memuat tiket Anda...
          </div>
        ) : tickets.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center shadow-sm">
            <Ticket className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-base font-semibold text-slate-900">Belum ada permintaan</p>
            <p className="text-sm text-slate-500 mt-1">
              Mulai ajukan layanan IT Support, UI/UX, atau DKV (Flyer, Zoom BG, Banner).
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link
                href="/portal/tickets/new"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-lg"
              >
                <Plus className="w-4 h-4" /> Buat Permintaan Pertama
              </Link>
              <Link
                href="/portal/queue"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg"
              >
                <ListOrdered className="w-4 h-4" /> Lihat Antrean
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {tickets.map((ticket) => (
              <Link key={ticket.id} href={`/portal/tickets/${ticket.id}`} className="block">
                <div className="bg-white border border-slate-200 rounded-xl p-4 hover:border-sky-400 hover:shadow-sm transition-all">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-mono text-xs font-semibold text-slate-600">
                          {ticket.ticket_number}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-700">
                          {SERVICE_LABEL[ticket.service_type] ?? ticket.service_type}
                        </span>
                        {ticket.queue_number && (
                          <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-[11px] font-semibold text-sky-700">
                            Antrean #{ticket.queue_number}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-slate-900 truncate">{ticket.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{timeAgo(ticket.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <PriorityBadge priority={ticket.priority} />
                      <TicketStatusBadge status={ticket.status} />
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </PortalShell>
  );
}

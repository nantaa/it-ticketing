'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Inbox,
  LayoutGrid,
  MonitorCog,
  Palette,
  Plus,
  Search,
  Ticket,
} from 'lucide-react';
import { PortalShell } from '@/components/layout/portal-shell';
import { TicketStatusBadge, PriorityBadge } from '@/components/ui/badges';
import { ListSkeletonRows } from '@/components/ui/skeleton';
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
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all');
  const [search, setSearch] = useState('');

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

  const activeCount = tickets.filter((t) => !['resolved', 'closed'].includes(t.status)).length;
  const doneCount = tickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length;

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      const isDone = t.status === 'resolved' || t.status === 'closed';
      if (filter === 'active' && isDone) return false;
      if (filter === 'done' && !isDone) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.ticket_number.toLowerCase().includes(q)
      );
    });
  }, [tickets, filter, search]);

  if (!_hasHydrated || !isAuthenticated || !user) return null;

  return (
    <PortalShell>
      <div className="space-y-6 slide-in">
        {/* Navy Hero Overview Band */}
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#0B2E54] via-[#0F3D6E] to-[#1A5A9E] text-white p-5 sm:p-6 shadow-sm">
          <div
            aria-hidden="true"
            className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-[#38BDF8]/15 blur-2xl"
          />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#93C5FD]">
                {user.department_name ? `Departemen ${user.department_name}` : 'Portal Karyawan'}
              </p>
              <h1 className="text-2xl font-bold tracking-tight mt-0.5">
                Halo, {user.name.split(' ')[0]}
              </h1>
              <p className="text-sm text-white/80 mt-1">
                Pantau status permintaan Anda atau ajukan layanan baru.
              </p>
            </div>
            <Link
              href="/portal/tickets/new"
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 bg-white hover:bg-[#F1F5F9] text-[#0F3D6E] text-sm font-semibold rounded-md transition-colors flex-shrink-0 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Ajukan layanan
            </Link>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {[
            { label: 'Total tiket', value: tickets.length, icon: Ticket, tone: 'bg-[#EAF1F8] text-[#0F3D6E]', accent: 'border-t-[#0F3D6E]' },
            { label: 'Diproses', value: activeCount, icon: Clock3, tone: 'bg-[#FEF3C7] text-[#B45309]', accent: 'border-t-[#B45309]' },
            { label: 'Selesai', value: doneCount, icon: CheckCircle2, tone: 'bg-[#ECFDF5] text-[#047857]', accent: 'border-t-[#047857]' },
          ].map(({ label, value, icon: Icon, tone, accent }) => (
            <div
              key={label}
              className={`bg-white border border-[#DCE1E7] border-t-2 ${accent} rounded-lg p-3.5 sm:p-4 flex items-center gap-3 shadow-sm`}
            >
              <span className={`w-9 h-9 rounded-lg hidden sm:flex items-center justify-center flex-shrink-0 ${tone}`}>
                <Icon className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs text-[#6B7280] truncate">{label}</p>
                <p className="text-xl sm:text-2xl font-bold text-[#111827] tabular leading-tight mt-0.5">
                  {value}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Quick-Launch Service Cards */}
        <div className="grid sm:grid-cols-3 gap-3">
          {[
            {
              href: '/portal/tickets/new?service=it',
              title: 'IT Support',
              desc: 'Hardware, jaringan, akun & aplikasi',
              icon: MonitorCog,
              tone: 'bg-[#EAF1F8] text-[#0F3D6E]',
            },
            {
              href: '/portal/tickets/new?service=uiux',
              title: 'UI / UX',
              desc: 'Wireframe, prototype & audit UX',
              icon: LayoutGrid,
              tone: 'bg-[#EEF2FF] text-[#4338CA]',
            },
            {
              href: '/portal/tickets/new?service=dkv',
              title: 'DKV (Design)',
              desc: 'Flyer K3, Zoom BG & banner',
              icon: Palette,
              tone: 'bg-[#FEF3C7] text-[#B45309]',
            },
          ].map(({ href, title, desc, icon: Icon, tone }) => (
            <Link
              key={title}
              href={href}
              className="group bg-white border border-[#DCE1E7] hover:border-[#0F3D6E]/50 rounded-lg p-4 flex items-center justify-between gap-3 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${tone}`}>
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#111827]">{title}</p>
                  <p className="text-xs text-[#6B7280] truncate">{desc}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#9CA3AF] group-hover:text-[#0F3D6E] group-hover:translate-x-0.5 transition-all flex-shrink-0" />
            </Link>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="inline-flex bg-[#EFF2F5] p-1 rounded-lg self-start" role="tablist">
            {[
              { key: 'all' as const, label: `Semua (${tickets.length})` },
              { key: 'active' as const, label: `Aktif (${activeCount})` },
              { key: 'done' as const, label: `Selesai (${doneCount})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={filter === tab.key}
                onClick={() => setFilter(tab.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors tabular ${
                  filter === tab.key
                    ? 'bg-white text-[#0F3D6E] shadow-sm font-semibold'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor atau judul..."
              className="w-full h-9 pl-8 pr-3 bg-white border border-[#DCE1E7] rounded-md text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F3D6E]"
            />
          </div>
        </div>

        {/* Ticket List */}
        {loading ? (
          <ListSkeletonRows rows={4} />
        ) : filteredTickets.length === 0 ? (
          <div className="bg-white border border-[#DCE1E7] rounded-lg p-12 text-center">
            <span className="w-11 h-11 mx-auto rounded-full bg-[#EFF2F5] text-[#6B7280] flex items-center justify-center">
              <Inbox className="w-5 h-5" />
            </span>
            <p className="text-base font-semibold text-[#111827] mt-3">
              {tickets.length === 0 ? 'Belum ada permintaan' : 'Tidak ada tiket sesuai filter'}
            </p>
            <p className="text-sm text-[#6B7280] mt-1 max-w-md mx-auto">
              {tickets.length === 0
                ? 'Pilih salah satu kartu layanan di atas untuk membuat permintaan pertama Anda.'
                : 'Coba ubah kata kunci pencarian atau tab status.'}
            </p>
            {tickets.length === 0 && (
              <div className="mt-5">
                <Link
                  href="/portal/tickets/new"
                  className="inline-flex items-center gap-1.5 h-10 px-5 bg-[#0F3D6E] hover:bg-[#0B2E54] text-white text-sm font-semibold rounded-md"
                >
                  Buat permintaan pertama
                </Link>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white border border-[#DCE1E7] rounded-lg divide-y divide-[#EFF2F5]">
            {filteredTickets.map((ticket) => (
              <Link
                key={ticket.id}
                href={`/portal/tickets/${ticket.id}`}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 px-4 sm:px-5 py-4 hover:bg-[#F6F7F9] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#6B7280] tabular mb-1">
                    <span className="font-semibold text-[#0F3D6E]">{ticket.ticket_number}</span>
                    <span>{SERVICE_LABEL[ticket.service_type] ?? ticket.service_type}</span>
                    {ticket.queue_number && (
                      <span className="font-medium text-[#374151]">Antrean #{ticket.queue_number}</span>
                    )}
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

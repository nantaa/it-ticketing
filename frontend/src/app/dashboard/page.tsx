'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Clock3,
  Inbox,
  Plus,
  Timer,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthGuard } from '@/components/layout/auth-guard';
import { TicketStatusBadge, PriorityBadge } from '@/components/ui/badges';
import { DeltaHeroOrnament } from '@/components/ui/ornaments';
import { ListSkeletonRows, Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/utils';
import type { DashboardStats, PaginatedResponse, Ticket } from '@/lib/types';

const EMPTY_STATS: DashboardStats = {
  total_tickets: 0,
  open_tickets: 0,
  in_progress_tickets: 0,
  resolved_today: 0,
  avg_resolution_hours: 0,
  sla_breaches: 0,
  tickets_by_priority: { low: 0, medium: 0, high: 0, critical: 0 },
  tickets_by_status: { open: 0, in_progress: 0, resolved: 0, closed: 0 },
  recent_tickets: [],
};

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS);
  const [recentTickets, setRecentTickets] = useState<Ticket[]>([]);
  const [trackCounts, setTrackCounts] = useState({ it: 0, uiux: 0, dkv: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.admin.reports.summary() as Promise<DashboardStats>,
      api.tickets.list({ per_page: '100' }) as Promise<PaginatedResponse<Ticket>>,
    ])
      .then(([sData, tData]) => {
        setStats(sData);
        const rows = tData.data ?? [];
        setRecentTickets(rows.slice(0, 8));
        setTrackCounts({
          it: rows.filter((t) => t.service_type === 'it').length,
          uiux: rows.filter((t) => t.service_type === 'uiux').length,
          dkv: rows.filter((t) => t.service_type === 'dkv').length,
        });
      })
      .catch(() => {
        setStats(EMPTY_STATS);
        setRecentTickets([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const totalPriority = Object.values(stats.tickets_by_priority).reduce((a, b) => a + b, 0) || 1;
  const totalTrack = trackCounts.it + trackCounts.uiux + trackCounts.dkv || 1;

  return (
    <AuthGuard requiredRole="agent">
      <DashboardLayout>
        <div className="space-y-6 slide-in">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B2E54] via-[#0F3D6E] to-[#1A5A9E] text-white p-6 sm:p-7 shadow-sm">
            <DeltaHeroOrnament className="hidden sm:block absolute right-0 top-0 h-full w-auto opacity-95" />
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 max-w-2xl">
              <div>
                <p className="text-xs font-medium text-[#93C5FD]">Pusat Kendali Operasional</p>
                <h2 className="text-2xl font-bold tracking-tight mt-0.5">
                  Ringkasan operasional
                </h2>
                <p className="text-sm text-white/80 mt-1">
                  Data langsung dari antrean IT Support, UI/UX, dan DKV.
                </p>
              </div>
              <Link
                href="/dashboard/tickets/new"
                className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-md bg-white hover:bg-[#F1F5F9] text-sm font-semibold text-[#0F3D6E] transition-colors shadow-sm flex-shrink-0"
              >
                <Plus className="w-4 h-4" /> Buat tiket
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-24 w-full rounded-lg" />
                ))}
              </div>
              <ListSkeletonRows rows={4} />
            </div>
          ) : (
            <>
              {/* KPI Grid with Real SLA Metrics */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {[
                  {
                    label: 'Terbuka / antrean',
                    value: stats.open_tickets,
                    sub: `${stats.total_tickets} total tiket`,
                    icon: Inbox,
                    tone: 'bg-[#EAF1F8] text-[#0F3D6E]',
                    accent: 'border-t-[#0F3D6E]',
                    danger: false,
                  },
                  {
                    label: 'Sedang dikerjakan',
                    value: stats.in_progress_tickets,
                    sub: `${stats.resolved_today} selesai hari ini`,
                    icon: Clock3,
                    tone: 'bg-[#FEF3C7] text-[#B45309]',
                    accent: 'border-t-[#B45309]',
                    danger: false,
                  },
                  {
                    label: 'Rata-rata selesai',
                    value: `${stats.avg_resolution_hours}j`,
                    sub: 'Waktu resolusi aktual',
                    icon: Timer,
                    tone: 'bg-[#ECFDF5] text-[#047857]',
                    accent: 'border-t-[#047857]',
                    danger: false,
                  },
                  {
                    label: 'Pelanggaran SLA',
                    value: stats.sla_breaches,
                    sub: stats.sla_breaches > 0 ? 'Perlu tindak lanjut segera' : 'Semua dalam batas SLA',
                    icon: AlertTriangle,
                    tone:
                      stats.sla_breaches > 0
                        ? 'bg-[#FEF2F2] text-[#B91C1C]'
                        : 'bg-[#F3F4F6] text-[#4B5563]',
                    accent: stats.sla_breaches > 0 ? 'border-t-[#B91C1C]' : 'border-t-[#9CA3AF]',
                    danger: stats.sla_breaches > 0,
                  },
                ].map(({ label, value, sub, icon: Icon, tone, accent, danger }) => (
                  <div
                    key={label}
                    className={`bg-white border border-t-2 ${accent} rounded-lg p-4 sm:p-5 shadow-sm ${
                      danger ? 'border-x-[#FCA5A5] border-b-[#FCA5A5]' : 'border-x-[#DCE1E7] border-b-[#DCE1E7]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-[#6B7280]">{label}</p>
                      <span className={`w-8 h-8 rounded-md flex items-center justify-center ${tone}`}>
                        <Icon className="w-4 h-4" />
                      </span>
                    </div>
                    <p
                      className={`text-2xl font-bold mt-2 tabular ${
                        danger ? 'text-[#B91C1C]' : 'text-[#111827]'
                      }`}
                    >
                      {value}
                    </p>
                    <p className="text-[11px] text-[#6B7280] mt-1">{sub}</p>
                  </div>
                ))}
              </div>

              {/* Distribution + Workload Row */}
              <div className="grid lg:grid-cols-2 gap-4">
                <div className="bg-white border border-[#DCE1E7] rounded-lg p-5">
                  <h3 className="text-sm font-semibold text-[#111827] mb-4">
                    Distribusi prioritas
                  </h3>
                  <div className="space-y-3">
                    {[
                      { label: 'Prioritas utama', count: stats.tickets_by_priority.critical, color: 'bg-[#B91C1C]' },
                      { label: 'Tinggi', count: stats.tickets_by_priority.high, color: 'bg-[#B45309]' },
                      { label: 'Sedang', count: stats.tickets_by_priority.medium, color: 'bg-[#0F3D6E]' },
                      { label: 'Rendah', count: stats.tickets_by_priority.low, color: 'bg-[#9CA3AF]' },
                    ].map((p) => (
                      <div key={p.label} className="flex items-center gap-3 text-xs">
                        <span className="w-28 text-[#4B5563]">{p.label}</span>
                        <div className="flex-1 h-2 bg-[#EFF2F5] rounded-full overflow-hidden">
                          <div
                            className={`h-full ${p.color} transition-all`}
                            style={{ width: `${Math.round((p.count / totalPriority) * 100)}%` }}
                          />
                        </div>
                        <span className="w-8 text-right font-semibold text-[#111827] tabular">
                          {p.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#DCE1E7] rounded-lg p-5">
                  <h3 className="text-sm font-semibold text-[#111827] mb-4">
                    Beban per tim layanan
                  </h3>
                  <div className="space-y-3">
                    {[
                      { label: 'IT Support', count: trackCounts.it, color: 'bg-[#0F3D6E]' },
                      { label: 'UI / UX', count: trackCounts.uiux, color: 'bg-[#4338CA]' },
                      { label: 'DKV (Design)', count: trackCounts.dkv, color: 'bg-[#B45309]' },
                    ].map((tr) => (
                      <div key={tr.label} className="flex items-center gap-3 text-xs">
                        <span className="w-28 text-[#4B5563]">{tr.label}</span>
                        <div className="flex-1 h-2 bg-[#EFF2F5] rounded-full overflow-hidden">
                          <div
                            className={`h-full ${tr.color} transition-all`}
                            style={{ width: `${Math.round((tr.count / totalTrack) * 100)}%` }}
                          />
                        </div>
                        <span className="w-8 text-right font-semibold text-[#111827] tabular">
                          {tr.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent Tickets */}
              <div className="bg-white border border-[#DCE1E7] rounded-lg overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#DCE1E7] flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#111827]">Tiket terbaru</h3>
                  <Link
                    href="/dashboard/tickets"
                    className="text-xs font-medium text-[#0F3D6E] hover:underline"
                  >
                    Lihat semua
                  </Link>
                </div>
                {recentTickets.length === 0 ? (
                  <p className="px-5 py-12 text-center text-sm text-[#6B7280]">
                    Belum ada tiket masuk.
                  </p>
                ) : (
                  <div className="divide-y divide-[#EFF2F5]">
                    {recentTickets.map((ticket) => (
                      <Link
                        key={ticket.id}
                        href={`/dashboard/tickets/${ticket.id}`}
                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-5 py-3.5 hover:bg-[#F6F7F9] transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0F3D6E] tabular">
                            {ticket.ticket_number}
                          </p>
                          <p className="text-sm font-medium text-[#111827] truncate">
                            {ticket.title}
                          </p>
                          <p className="text-xs text-[#6B7280]">{timeAgo(ticket.created_at)}</p>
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
            </>
          )}
        </div>
      </DashboardLayout>
    </AuthGuard>
  );
}

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, Plus } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthGuard } from '@/components/layout/auth-guard';
import { TicketStatusBadge, PriorityBadge } from '@/components/ui/badges';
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.admin.reports.summary() as Promise<DashboardStats>,
      api.tickets.list({ per_page: '10' }) as Promise<PaginatedResponse<Ticket>>,
    ])
      .then(([sData, tData]) => {
        setStats(sData);
        setRecentTickets(tData.data ?? []);
      })
      .catch(() => {
        setStats(EMPTY_STATS);
        setRecentTickets([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const totalPriority = Object.values(stats.tickets_by_priority).reduce((a, b) => a + b, 0) || 1;

  return (
    <AuthGuard requiredRole="agent">
      <DashboardLayout>
        <div className="space-y-8 slide-in">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 pb-4 border-b border-[#DCE1E7]">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#111827]">Ringkasan operasional</h2>
              <p className="text-sm text-[#4B5563] mt-1">
                Data langsung dari antrean IT Support, UI/UX, dan DKV.
              </p>
            </div>
            <Link
              href="/dashboard/tickets/new"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[#0F3D6E] hover:bg-[#0B2E54] text-sm font-semibold text-white transition-colors"
            >
              <Plus className="w-4 h-4" /> Buat tiket
            </Link>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20 text-sm text-[#6B7280]">
              <Loader2 className="w-4 h-4 animate-spin mr-2" /> Memuat data...
            </div>
          ) : (
            <>
              {/* Flat Hairline KPI Row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DCE1E7] rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-[#DCE1E7]">
                {[
                  { label: 'Terbuka / antrean', value: stats.open_tickets },
                  { label: 'Sedang dikerjakan', value: stats.in_progress_tickets },
                  { label: 'Selesai hari ini', value: stats.resolved_today },
                  { label: 'Total tiket', value: stats.total_tickets },
                ].map((kpi) => (
                  <div key={kpi.label} className="p-5">
                    <p className="text-xs text-[#6B7280]">{kpi.label}</p>
                    <p className="text-2xl font-bold text-[#111827] mt-1 tabular">{kpi.value}</p>
                  </div>
                ))}
              </div>

              {/* Priority Distribution */}
              <div className="bg-white border border-[#DCE1E7] rounded-lg p-5">
                <h3 className="text-sm font-semibold text-[#111827] mb-4">Distribusi prioritas</h3>
                <div className="space-y-3">
                  {[
                    { label: 'Prioritas utama', count: stats.tickets_by_priority.critical, color: 'bg-[#B91C1C]' },
                    { label: 'Tinggi', count: stats.tickets_by_priority.high, color: 'bg-[#B45309]' },
                    { label: 'Sedang', count: stats.tickets_by_priority.medium, color: 'bg-[#0F3D6E]' },
                    { label: 'Rendah', count: stats.tickets_by_priority.low, color: 'bg-[#9CA3AF]' },
                  ].map((p) => (
                    <div key={p.label} className="flex items-center gap-4 text-xs">
                      <span className="w-28 text-[#4B5563]">{p.label}</span>
                      <div className="flex-1 h-2 bg-[#EFF2F5] rounded-full overflow-hidden">
                        <div className={`h-full ${p.color}`} style={{ width: `${Math.round((p.count / totalPriority) * 100)}%` }} />
                      </div>
                      <span className="w-8 text-right font-semibold text-[#111827] tabular">{p.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Tickets */}
              <div className="bg-white border border-[#DCE1E7] rounded-lg overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#DCE1E7] flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#111827]">Tiket terbaru</h3>
                  <Link href="/dashboard/tickets" className="text-xs font-medium text-[#0F3D6E] hover:underline">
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
                          <p className="text-sm font-medium text-[#111827] truncate">{ticket.title}</p>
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

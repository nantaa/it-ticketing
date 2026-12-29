'use client';
import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthGuard } from '@/components/layout/auth-guard';
import { TicketTable } from '@/components/tickets/ticket-table';
import { TicketStatusBadge, PriorityBadge } from '@/components/ui/badges';
import { api } from '@/lib/api';
import { DashboardStats, Ticket, PaginatedResponse } from '@/lib/types';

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
import {
  Ticket as TicketIcon, TrendingUp, AlertTriangle, CheckCircle2,
  Clock, Zap, ArrowUpRight, Activity, MessageSquare, Loader2,
} from 'lucide-react';

function StatCard({
  label, value, sub, icon: Icon, color, trend,
}: {
  label: string; value: string | number; sub?: string;
  icon: React.ElementType; color: string; trend?: string;
}) {
  return (
    <div className="stat-card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-slate-500 font-medium">{label}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
          {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
        </div>
        <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center flex-shrink-0`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>
      {trend && (
        <div className="flex items-center gap-1 mt-3 text-xs text-emerald-400">
          <ArrowUpRight className="w-3.5 h-3.5" />
          <span>{trend}</span>
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentTickets, setRecentTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [statsData, ticketsData] = await Promise.all([
          api.admin.reports.summary() as Promise<DashboardStats>,
          api.tickets.list({ per_page: '5' }) as Promise<PaginatedResponse<Ticket>>,
        ]);
        setStats(statsData);
        setRecentTickets(ticketsData.data);
      } catch {
        setStats(EMPTY_STATS);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const s = stats ?? EMPTY_STATS;
  const criticalTickets = recentTickets.filter(
    (t) => t.priority === 'critical' && (t.status === 'open' || t.status === 'in_progress')
  );
  const totalPriorityCount = s ? Object.values(s.tickets_by_priority).reduce((a, b) => a + b, 0) || 1 : 1;

  return (
    <AuthGuard requiredRole="agent">
      <DashboardLayout>
        <div className="space-y-6 slide-in">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-white">Overview</h2>
              <p className="text-sm text-slate-500 mt-0.5" suppressHydrationWarning>
                {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
              <span className="w-2 h-2 rounded-full bg-emerald-400 pulse-ring" />
              <span className="text-xs font-medium text-emerald-400">Live</span>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading dashboard...
            </div>
          ) : (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard label="Open Tickets" value={s.open_tickets} sub="Awaiting response" icon={TicketIcon} color="bg-sky-500" />
                <StatCard label="In Progress" value={s.in_progress_tickets} sub="Being handled" icon={Activity} color="bg-amber-500" />
                <StatCard label="Resolved Today" value={s.resolved_today} sub="Closed successfully" icon={CheckCircle2} color="bg-emerald-500" />
                <StatCard label="SLA Breaches" value={s.sla_breaches} sub="Require attention" icon={AlertTriangle} color="bg-red-500" />
              </div>

              {/* Second row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="stat-card p-4 col-span-2">
                  <p className="text-xs text-slate-500 font-medium mb-3">Tickets by Priority</p>
                  <div className="space-y-2">
                    {([
                      { key: 'critical', label: 'Critical', count: s.tickets_by_priority.critical, color: 'bg-red-500' },
                      { key: 'high', label: 'High', count: s.tickets_by_priority.high, color: 'bg-orange-500' },
                      { key: 'medium', label: 'Medium', count: s.tickets_by_priority.medium, color: 'bg-blue-500' },
                      { key: 'low', label: 'Low', count: s.tickets_by_priority.low, color: 'bg-slate-500' },
                    ] as const).map((p) => (
                      <div key={p.key} className="flex items-center gap-3">
                        <span className="text-xs text-slate-400 w-12">{p.label}</span>
                        <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${p.color} rounded-full transition-all`}
                            style={{ width: `${((p.count / totalPriorityCount) * 100).toFixed(1)}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-500 w-6 text-right">{p.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="stat-card p-4">
                  <p className="text-xs text-slate-500 font-medium mb-1">Avg. Resolution</p>
                  <p className="text-2xl font-bold text-white">{s.avg_resolution_hours}h</p>
                  <p className="text-xs text-slate-500 mt-0.5">per ticket</p>
                </div>
                <div className="stat-card p-4">
                  <p className="text-xs text-slate-500 font-medium mb-1">Total Tickets</p>
                  <p className="text-2xl font-bold text-white">{s.total_tickets}</p>
                  <p className="text-xs text-slate-500 mt-0.5">all time</p>
                </div>
              </div>

              {/* Critical Alerts */}
              {criticalTickets.length > 0 && (
                <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Zap className="w-4 h-4 text-red-400" />
                    <h3 className="text-sm font-semibold text-red-400">Critical Tickets — Needs Immediate Attention</h3>
                  </div>
                  <div className="space-y-2">
                    {criticalTickets.map((t) => (
                      <div key={t.id} className="flex items-center justify-between p-2.5 bg-red-500/5 rounded-lg border border-red-500/10">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-slate-500">{t.ticket_number}</span>
                          <span className="text-sm text-white font-medium">{t.title}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <TicketStatusBadge status={t.status} />
                          {!t.assigned_agent && (
                            <span className="text-xs text-red-400 font-medium">⚠ Unassigned</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Tickets */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-slate-500" />
                    Recent Tickets
                  </h3>
                  <a href="/dashboard/tickets" className="text-xs text-sky-400 hover:text-sky-300 transition-colors">
                    View all →
                  </a>
                </div>
                <TicketTable tickets={recentTickets} />
              </div>
            </>
          )}
        </div>
      </DashboardLayout>
    </AuthGuard>
  );
}

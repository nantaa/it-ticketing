'use client';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { mockDashboardStats } from '@/lib/mock-data';
import { BarChart3, TrendingUp, Clock, Users } from 'lucide-react';

const stats = mockDashboardStats;

export default function AdminReportsPage() {
  const byStatus = [
    { label: 'Open', value: stats.tickets_by_status.open, color: 'bg-sky-500', pct: (stats.tickets_by_status.open / stats.total_tickets * 100).toFixed(0) },
    { label: 'In Progress', value: stats.tickets_by_status.in_progress, color: 'bg-amber-500', pct: (stats.tickets_by_status.in_progress / stats.total_tickets * 100).toFixed(0) },
    { label: 'Resolved', value: stats.tickets_by_status.resolved, color: 'bg-emerald-500', pct: (stats.tickets_by_status.resolved / stats.total_tickets * 100).toFixed(0) },
    { label: 'Closed', value: stats.tickets_by_status.closed, color: 'bg-slate-500', pct: (stats.tickets_by_status.closed / stats.total_tickets * 100).toFixed(0) },
  ];

  const byPriority = [
    { label: 'Critical', value: stats.tickets_by_priority.critical, color: 'bg-red-500', pct: (stats.tickets_by_priority.critical / stats.total_tickets * 100).toFixed(0) },
    { label: 'High', value: stats.tickets_by_priority.high, color: 'bg-orange-500', pct: (stats.tickets_by_priority.high / stats.total_tickets * 100).toFixed(0) },
    { label: 'Medium', value: stats.tickets_by_priority.medium, color: 'bg-blue-500', pct: (stats.tickets_by_priority.medium / stats.total_tickets * 100).toFixed(0) },
    { label: 'Low', value: stats.tickets_by_priority.low, color: 'bg-slate-500', pct: (stats.tickets_by_priority.low / stats.total_tickets * 100).toFixed(0) },
  ];

  const agentStats = [
    { name: 'Budi Santoso', resolved: 42, avgHours: 3.8, open: 5 },
    { name: 'Siti Rahayu', resolved: 38, avgHours: 4.5, open: 7 },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6 slide-in">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Reports & Analytics</h2>
            <p className="text-sm text-slate-500 mt-0.5">System overview and performance metrics</p>
          </div>
          <div className="flex items-center gap-2">
            <select className="h-8 px-3 text-xs bg-white/5 border border-white/10 rounded-lg text-slate-300 focus:outline-none">
              <option>Last 30 days</option>
              <option>Last 7 days</option>
              <option>This month</option>
            </select>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Tickets', value: stats.total_tickets, icon: BarChart3, color: 'text-sky-400' },
            { label: 'Avg. Resolution', value: `${stats.avg_resolution_hours}h`, icon: Clock, color: 'text-emerald-400' },
            { label: 'SLA Breaches', value: stats.sla_breaches, icon: TrendingUp, color: 'text-red-400' },
            { label: 'Active Agents', value: 2, icon: Users, color: 'text-purple-400' },
          ].map((card) => (
            <div key={card.label} className="stat-card p-5">
              <card.icon className={`w-5 h-5 ${card.color} mb-3`} />
              <p className="text-2xl font-bold text-white">{card.value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{card.label}</p>
            </div>
          ))}
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* By Status */}
          <div className="bg-[#13181f] border border-white/[0.07] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white mb-4">Tickets by Status</h3>
            <div className="space-y-3">
              {byStatus.map((item) => (
                <div key={item.label} className="flex items-center gap-3">
                  <span className="text-xs text-slate-400 w-20">{item.label}</span>
                  <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.color} rounded-full`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                  <span className="text-xs text-slate-500 w-8 text-right">{item.value}</span>
                  <span className="text-xs text-slate-600 w-8">{item.pct}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* By Priority */}
          <div className="bg-[#13181f] border border-white/[0.07] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white mb-4">Tickets by Priority</h3>
            <div className="space-y-3">
              {byPriority.map((item) => (
                <div key={item.label} className="flex items-center gap-3">
                  <span className="text-xs text-slate-400 w-20">{item.label}</span>
                  <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.color} rounded-full`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                  <span className="text-xs text-slate-500 w-8 text-right">{item.value}</span>
                  <span className="text-xs text-slate-600 w-8">{item.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Agent Performance */}
        <div className="bg-[#13181f] border border-white/[0.07] rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Agent Performance</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.07]">
                <th className="text-left pb-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Agent</th>
                <th className="text-left pb-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Resolved</th>
                <th className="text-left pb-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Open</th>
                <th className="text-left pb-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Avg. Resolution</th>
              </tr>
            </thead>
            <tbody>
              {agentStats.map((agent) => (
                <tr key={agent.name} className="border-b border-white/[0.04] last:border-0">
                  <td className="py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center text-[11px] font-bold text-white">
                        {agent.name.charAt(0)}
                      </div>
                      <span className="text-sm text-white">{agent.name}</span>
                    </div>
                  </td>
                  <td className="py-3">
                    <span className="text-sm text-emerald-400 font-medium">{agent.resolved}</span>
                  </td>
                  <td className="py-3">
                    <span className="text-sm text-amber-400 font-medium">{agent.open}</span>
                  </td>
                  <td className="py-3">
                    <span className="text-sm text-slate-300">{agent.avgHours}h</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}

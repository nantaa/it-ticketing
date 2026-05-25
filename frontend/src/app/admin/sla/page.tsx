'use client';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Clock, Plus, Check } from 'lucide-react';

const defaultRules = [
  { id: 1, priority: 'critical', response_time_minutes: 30, resolution_time_minutes: 240, is_active: true },
  { id: 2, priority: 'high', response_time_minutes: 120, resolution_time_minutes: 480, is_active: true },
  { id: 3, priority: 'medium', response_time_minutes: 480, resolution_time_minutes: 1440, is_active: true },
  { id: 4, priority: 'low', response_time_minutes: 1440, resolution_time_minutes: 4320, is_active: true },
];

const PRIORITY_COLORS: Record<string, string> = {
  critical: 'text-red-400',
  high: 'text-orange-400',
  medium: 'text-blue-400',
  low: 'text-slate-400',
};

function formatMinutes(mins: number): string {
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export default function AdminSlaPage() {
  return (
    <DashboardLayout>
      <div className="space-y-5 slide-in max-w-3xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">SLA Rules</h2>
            <p className="text-sm text-slate-500 mt-0.5">Define response and resolution time targets per priority</p>
          </div>
          <button
            id="add-sla-btn"
            className="flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Rule
          </button>
        </div>

        <div className="grid gap-4">
          {defaultRules.map((rule) => (
            <div
              key={rule.id}
              className="bg-[#13181f] border border-white/[0.07] rounded-xl p-5 flex items-center gap-5"
            >
              <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/[0.07] flex items-center justify-center flex-shrink-0">
                <Clock className={`w-5 h-5 ${PRIORITY_COLORS[rule.priority]}`} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-sm font-semibold capitalize ${PRIORITY_COLORS[rule.priority]}`}>
                    {rule.priority} Priority
                  </span>
                  {rule.is_active && (
                    <span className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-2 py-0.5 rounded-full">
                      <Check className="w-2.5 h-2.5" /> Active
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[10px] text-slate-600 mb-0.5">First Response</p>
                    <p className="text-sm font-medium text-white">{formatMinutes(rule.response_time_minutes)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-600 mb-0.5">Resolution Time</p>
                    <p className="text-sm font-medium text-white">{formatMinutes(rule.resolution_time_minutes)}</p>
                  </div>
                </div>
              </div>
              <button className="text-xs text-sky-400 hover:text-sky-300 transition-colors flex-shrink-0">Edit</button>
            </div>
          ))}
        </div>

        <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20">
          <p className="text-xs text-amber-400 font-medium">⚠ SLA timers start when a ticket is created and stop when it reaches "Resolved" status.</p>
        </div>
      </div>
    </DashboardLayout>
  );
}

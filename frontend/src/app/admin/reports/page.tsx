'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthGuard } from '@/components/layout/auth-guard';
import { BarChart3, CheckCircle2, Clock, AlertTriangle, Loader2 } from 'lucide-react';
import { DashboardStats } from '@/lib/types';

export default function AdminReportsPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/admin/reports/summary', { credentials: 'include' })
      .then(async (r) => {
        if (!r.ok) throw new Error('Gagal memuat laporan.');
        return r.json();
      })
      .then((d: DashboardStats) => setStats(d))
      .catch((e) => setError(e instanceof Error ? e.message : 'Gagal memuat laporan.'))
      .finally(() => setLoading(false));
  }, []);

  const total = stats?.total_tickets ?? 0;
  const pct = (val: number) => (total > 0 ? Math.round((val / total) * 100) : 0);

  return (
    <AuthGuard requiredRole="agent">
      <DashboardLayout>
        <div className="space-y-6 slide-in">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Laporan &amp; Ringkasan</h2>
            <p className="text-sm text-slate-500 mt-0.5">Ringkasan kinerja layanan dan kepatuhan SLA secara langsung</p>
          </div>

          {error && (
            <div className="px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-20 text-slate-500 text-sm">
              <Loader2 className="w-5 h-5 animate-spin mr-2" /> Memuat laporan...
            </div>
          ) : stats ? (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Tiket', value: stats.total_tickets, icon: BarChart3, color: 'text-sky-700' },
                  { label: 'Terbuka / Antrean', value: stats.open_tickets, icon: Clock, color: 'text-amber-700' },
                  { label: 'Rata-rata Selesai', value: `${stats.avg_resolution_hours}j`, icon: CheckCircle2, color: 'text-emerald-700' },
                  { label: 'Pelanggaran SLA', value: stats.sla_breaches, icon: AlertTriangle, color: 'text-red-700' },
                ].map((card) => (
                  <div key={card.label} className="stat-card p-5 shadow-sm">
                    <card.icon className={`w-5 h-5 ${card.color} mb-3`} />
                    <p className="text-2xl font-bold text-slate-900 tabular">{card.value}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{card.label}</p>
                  </div>
                ))}
              </div>

              {total === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                  <p className="text-sm font-medium text-slate-700">Belum ada data tiket</p>
                  <p className="text-xs text-slate-500 mt-1">Laporan status dan prioritas akan otomatis terisi setelah tiket pertama masuk.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <h3 className="text-sm font-semibold text-slate-900 mb-4">Tiket per Status</h3>
                    <div className="space-y-3">
                      {[
                        { label: 'Terbuka', value: stats.tickets_by_status.open, color: 'bg-sky-600' },
                        { label: 'Dikerjakan', value: stats.tickets_by_status.in_progress, color: 'bg-amber-500' },
                        { label: 'Selesai', value: stats.tickets_by_status.resolved, color: 'bg-emerald-600' },
                        { label: 'Ditutup', value: stats.tickets_by_status.closed, color: 'bg-slate-400' },
                      ].map((item) => (
                        <div key={item.label} className="flex items-center gap-3">
                          <span className="text-xs text-slate-600 w-24">{item.label}</span>
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div className={`h-full ${item.color} rounded-full`} style={{ width: `${pct(item.value)}%` }} />
                          </div>
                          <span className="text-xs font-medium text-slate-700 w-8 text-right">{item.value}</span>
                          <span className="text-xs text-slate-500 w-10 text-right">{pct(item.value)}%</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <h3 className="text-sm font-semibold text-slate-900 mb-4">Tiket per Prioritas</h3>
                    <div className="space-y-3">
                      {[
                        { label: 'Prioritas Utama', value: stats.tickets_by_priority.critical, color: 'bg-red-600' },
                        { label: 'Tinggi', value: stats.tickets_by_priority.high, color: 'bg-orange-500' },
                        { label: 'Sedang', value: stats.tickets_by_priority.medium, color: 'bg-blue-600' },
                        { label: 'Rendah', value: stats.tickets_by_priority.low, color: 'bg-slate-400' },
                      ].map((item) => (
                        <div key={item.label} className="flex items-center gap-3">
                          <span className="text-xs text-slate-600 w-28">{item.label}</span>
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div className={`h-full ${item.color} rounded-full`} style={{ width: `${pct(item.value)}%` }} />
                          </div>
                          <span className="text-xs font-medium text-slate-700 w-8 text-right">{item.value}</span>
                          <span className="text-xs text-slate-500 w-10 text-right">{pct(item.value)}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      </DashboardLayout>
    </AuthGuard>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthGuard } from '@/components/layout/auth-guard';
import { Clock, Check, Loader2 } from 'lucide-react';

interface SlaRuleRow {
  id: number;
  priority: 'low' | 'medium' | 'high' | 'critical';
  responseTimeMinutes: number;
  resolutionTimeMinutes: number;
  isActive: boolean;
}

const PRIORITY_STYLE: Record<string, { label: string; color: string }> = {
  critical: { label: 'Prioritas Utama (Management)', color: 'text-red-700' },
  high: { label: 'Tinggi', color: 'text-orange-700' },
  medium: { label: 'Sedang', color: 'text-blue-700' },
  low: { label: 'Rendah', color: 'text-slate-700' },
};

function formatMinutes(mins: number): string {
  if (mins < 60) return `${mins} menit`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} jam ${m} menit` : `${h} jam`;
}

export default function AdminSlaPage() {
  const [rules, setRules] = useState<SlaRuleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/admin/sla-rules', { credentials: 'include' })
      .then(async (r) => {
        if (!r.ok) throw new Error('Gagal memuat aturan SLA.');
        return r.json();
      })
      .then((d) => setRules(d.data ?? []))
      .catch((e) => setError(e instanceof Error ? e.message : 'Gagal memuat aturan SLA.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AuthGuard requiredRole="agent">
      <DashboardLayout>
        <div className="space-y-5 slide-in max-w-3xl">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Aturan SLA</h2>
            <p className="text-sm text-slate-500 mt-0.5">Target waktu respon pertama dan penyelesaian per tingkat prioritas</p>
          </div>

          {error && (
            <div className="px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-14 text-slate-500 text-sm">
              <Loader2 className="w-5 h-5 animate-spin mr-2" /> Memuat aturan SLA...
            </div>
          ) : (
            <div className="grid gap-3">
              {rules.map((rule) => {
                const st = PRIORITY_STYLE[rule.priority] ?? PRIORITY_STYLE.medium;
                return (
                  <div key={rule.id} className="bg-white border border-slate-200 rounded-xl p-5 flex items-center gap-4 shadow-sm">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center flex-shrink-0">
                      <Clock className={`w-5 h-5 ${st.color}`} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className={`text-sm font-semibold ${st.color}`}>{st.label}</span>
                        {rule.isActive && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                            <Check className="w-2.5 h-2.5" /> Aktif
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <span className="text-slate-500 block">Respon Pertama</span>
                          <span className="text-slate-900 font-semibold">{formatMinutes(rule.responseTimeMinutes)}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Target Selesai</span>
                          <span className="text-slate-900 font-semibold">{formatMinutes(rule.resolutionTimeMinutes)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DashboardLayout>
    </AuthGuard>
  );
}

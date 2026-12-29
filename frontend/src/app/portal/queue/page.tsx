'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Clock, ListOrdered, Loader2, Monitor, Layout, Palette } from 'lucide-react';
import { PortalShell } from '@/components/layout/portal-shell';
import { PriorityBadge, TicketStatusBadge } from '@/components/ui/badges';
import { useAuthStore } from '@/lib/store';
import type { QueueItem, ServiceType } from '@/lib/types';

const TRACKS: Array<{ key: ServiceType; label: string; icon: typeof Monitor }> = [
  { key: 'it', label: 'IT Support', icon: Monitor },
  { key: 'uiux', label: 'UI / UX', icon: Layout },
  { key: 'dkv', label: 'DKV (Design)', icon: Palette },
];

export default function PortalQueuePage() {
  const router = useRouter();
  const { isAuthenticated, _hasHydrated } = useAuthStore();
  const [track, setTrack] = useState<ServiceType>('dkv');
  const [items, setItems] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!_hasHydrated) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }

    setLoading(true);
    setError('');
    fetch(`/api/queue?service_type=${track}`, { credentials: 'include' })
      .then(async (r) => {
        if (!r.ok) throw new Error('Gagal memuat antrean.');
        return r.json();
      })
      .then((d) => setItems(Array.isArray(d.data) ? d.data : []))
      .catch((e) => setError(e instanceof Error ? e.message : 'Gagal memuat antrean.'))
      .finally(() => setLoading(false));
  }, [_hasHydrated, isAuthenticated, track, router]);

  if (!_hasHydrated || !isAuthenticated) return null;

  return (
    <PortalShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Antrean Layanan</h1>
          <p className="text-sm text-slate-600 mt-1">
            Urutan pekerjaan aktif secara transparan per tim (detail pribadi dan isi brief tidak ditampilkan).
          </p>
        </div>

        {/* Track Tabs */}
        <div className="flex flex-wrap gap-2">
          {TRACKS.map(({ key, label, icon: Icon }) => {
            const active = track === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTrack(key)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border transition-colors ${
                  active
                    ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            );
          })}
        </div>

        {error && (
          <div className="px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-sm text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin mr-2" /> Memuat antrean...
            </div>
          ) : items.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <ListOrdered className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-700">Antrean kosong</p>
              <p className="text-xs text-slate-500 mt-1">Tidak ada tiket aktif pada tim ini saat ini.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600">Urutan</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600">No. Tiket</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 hidden sm:table-cell">Kategori</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600">Prioritas</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600">Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 hidden md:table-cell">Estimasi Selesai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-sky-50 border border-sky-200 text-xs font-bold text-sky-700">
                          #{item.queue_number}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-900">
                        {item.ticket_number}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 hidden sm:table-cell">
                        {item.category ?? '-'}
                      </td>
                      <td className="px-4 py-3.5">
                        <PriorityBadge priority={item.priority} />
                      </td>
                      <td className="px-4 py-3.5">
                        <TicketStatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 hidden md:table-cell">
                        {item.estimated_completion_at ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            {new Date(item.estimated_completion_at).toLocaleString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </PortalShell>
  );
}

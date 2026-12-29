'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { PortalShell } from '@/components/layout/portal-shell';
import { PriorityBadge, TicketStatusBadge } from '@/components/ui/badges';
import { useAuthStore } from '@/lib/store';
import type { QueueItem, ServiceType } from '@/lib/types';

const TRACKS: Array<{ key: ServiceType; label: string }> = [
  { key: 'it', label: 'IT Support' },
  { key: 'uiux', label: 'UI / UX' },
  { key: 'dkv', label: 'DKV (Design)' },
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
        <div className="pb-4 border-b border-[#DCE1E7]">
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Antrean layanan</h1>
          <p className="text-sm text-[#4B5563] mt-1">
            Urutan pekerjaan aktif per tim. Detail pribadi dan isi brief tidak ditampilkan.
          </p>
        </div>

        <div className="flex border-b border-[#DCE1E7] gap-6" role="tablist">
          {TRACKS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={track === key}
              onClick={() => setTrack(key)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                track === key
                  ? 'border-[#0F3D6E] text-[#0F3D6E] font-semibold'
                  : 'border-transparent text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {error && (
          <div className="px-4 py-3 rounded-md bg-[#FEF2F2] border border-[#FCA5A5] text-sm text-[#B91C1C]">
            {error}
          </div>
        )}

        <div className="bg-white border border-[#DCE1E7] rounded-lg overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-sm text-[#6B7280]">
              <Loader2 className="w-4 h-4 animate-spin mr-2" /> Memuat antrean...
            </div>
          ) : items.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-semibold text-[#111827]">Antrean kosong</p>
              <p className="text-xs text-[#6B7280] mt-1">Tidak ada tiket aktif pada tim ini saat ini.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F6F7F9] border-b border-[#DCE1E7]">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Urutan</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Nomor tiket</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563] hidden sm:table-cell">Kategori</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Prioritas</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563] hidden md:table-cell">Estimasi selesai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF2F5]">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F6F7F9] transition-colors">
                      <td className="px-4 py-3.5 text-sm font-bold text-[#0F3D6E] tabular">#{item.queue_number}</td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-[#111827] tabular">{item.ticket_number}</td>
                      <td className="px-4 py-3.5 text-xs text-[#4B5563] hidden sm:table-cell">{item.category ?? '-'}</td>
                      <td className="px-4 py-3.5"><PriorityBadge priority={item.priority} /></td>
                      <td className="px-4 py-3.5"><TicketStatusBadge status={item.status} /></td>
                      <td className="px-4 py-3.5 text-xs text-[#4B5563] tabular hidden md:table-cell">
                        {item.estimated_completion_at
                          ? new Date(item.estimated_completion_at).toLocaleString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '-'}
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

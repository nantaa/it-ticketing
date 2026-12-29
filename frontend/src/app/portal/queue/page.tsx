'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Clock3, ListOrdered, ShieldCheck } from 'lucide-react';
import { PortalShell } from '@/components/layout/portal-shell';
import { PriorityBadge, TicketStatusBadge } from '@/components/ui/badges';
import { ListSkeletonRows } from '@/components/ui/skeleton';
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

  const inProgressItem = items.find((i) => i.status === 'in_progress');
  const trackLabel = TRACKS.find((t) => t.key === track)?.label ?? track;

  return (
    <PortalShell>
      <div className="space-y-6 slide-in">
        <div className="pb-4 border-b border-[#DCE1E7]">
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Antrean layanan</h1>
          <p className="text-sm text-[#4B5563] mt-1 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0F3D6E] flex-shrink-0" />
            Urutan pekerjaan aktif per tim. Identitas pemohon dan isi brief disembunyikan.
          </p>
        </div>

        {/* Scrollable Track Tabs */}
        <div className="flex overflow-x-auto border-b border-[#DCE1E7] gap-6" role="tablist">
          {TRACKS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={track === key}
              onClick={() => setTrack(key)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap -mb-px ${
                track === key
                  ? 'border-[#0F3D6E] text-[#0F3D6E] font-semibold'
                  : 'border-transparent text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Track Overview Strip */}
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="bg-white border border-[#DCE1E7] rounded-lg p-4 flex items-center gap-3">
            <span className="w-9 h-9 rounded-lg bg-[#EAF1F8] text-[#0F3D6E] flex items-center justify-center flex-shrink-0">
              <ListOrdered className="w-4 h-4" />
            </span>
            <div>
              <p className="text-xs text-[#6B7280]">Total antrean aktif ({trackLabel})</p>
              <p className="text-xl font-bold text-[#111827] tabular">{items.length}</p>
            </div>
          </div>

          <div className="bg-white border border-[#DCE1E7] rounded-lg p-4 flex items-center gap-3">
            <span className="w-9 h-9 rounded-lg bg-[#FEF3C7] text-[#B45309] flex items-center justify-center flex-shrink-0">
              <Clock3 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-[#6B7280]">Sedang dikerjakan saat ini</p>
              <p className="text-sm font-bold text-[#111827] truncate tabular">
                {inProgressItem
                  ? `${inProgressItem.ticket_number} (#${inProgressItem.queue_number})`
                  : 'Belum ada'}
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="px-4 py-3 rounded-md bg-[#FEF2F2] border border-[#FCA5A5] text-sm text-[#B91C1C]">
            {error}
          </div>
        )}

        {loading ? (
          <ListSkeletonRows rows={4} />
        ) : items.length === 0 ? (
          <div className="bg-white border border-[#DCE1E7] rounded-lg px-6 py-16 text-center">
            <p className="text-sm font-semibold text-[#111827]">Antrean kosong</p>
            <p className="text-xs text-[#6B7280] mt-1">
              Tidak ada tiket aktif pada tim {trackLabel} saat ini.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="md:hidden space-y-2.5">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-[#DCE1E7] rounded-lg p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#EAF1F8] text-[#0F3D6E] text-xs font-bold tabular">
                        #{item.queue_number}
                      </span>
                      <span className="text-sm font-semibold text-[#111827] tabular">
                        {item.ticket_number}
                      </span>
                    </span>
                    <PriorityBadge priority={item.priority} />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#4B5563]">
                    <span>{item.category ?? '-'}</span>
                    <TicketStatusBadge status={item.status} />
                  </div>
                  {item.estimated_completion_at && (
                    <p className="text-[11px] text-[#6B7280] tabular">
                      Estimasi selesai:{' '}
                      {new Date(item.estimated_completion_at).toLocaleString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block bg-white border border-[#DCE1E7] rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F6F7F9] border-b border-[#DCE1E7]">
                    <tr>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Urutan</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Nomor tiket</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Kategori</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Prioritas</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Status</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Estimasi selesai</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF2F5]">
                    {items.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F6F7F9] transition-colors">
                        <td className="px-4 py-3.5 text-sm font-bold text-[#0F3D6E] tabular">
                          #{item.queue_number}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold text-[#111827] tabular">
                          {item.ticket_number}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#4B5563]">
                          {item.category ?? '-'}
                        </td>
                        <td className="px-4 py-3.5"><PriorityBadge priority={item.priority} /></td>
                        <td className="px-4 py-3.5"><TicketStatusBadge status={item.status} /></td>
                        <td className="px-4 py-3.5 text-xs text-[#4B5563] tabular">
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
            </div>
          </>
        )}
      </div>
    </PortalShell>
  );
}

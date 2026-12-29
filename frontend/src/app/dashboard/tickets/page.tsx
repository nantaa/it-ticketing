'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthGuard } from '@/components/layout/auth-guard';
import { TicketStatusBadge, PriorityBadge } from '@/components/ui/badges';
import { TicketFilters } from '@/components/tickets/ticket-filters';
import { ListSkeletonRows } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/utils';
import type { PaginatedResponse, Ticket, TicketPriority, TicketStatus } from '@/lib/types';

export default function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [serviceFilter, setServiceFilter] = useState<'' | 'it' | 'uiux' | 'dkv'>('');
  const [scope, setScope] = useState<'all' | 'assigned' | 'mine'>('all');
  const [filters, setFilters] = useState<{
    status: TicketStatus | '';
    priority: TicketPriority | '';
    search: string;
  }>({ status: '', priority: '', search: '' });

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {};
      if (scope !== 'all') params.scope = scope;
      if (serviceFilter) params.service_type = serviceFilter;
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.search.trim()) params.search = filters.search.trim();
      const data = (await api.tickets.list(params)) as PaginatedResponse<Ticket>;
      setTickets(data.data ?? []);
      setTotal(data.total ?? 0);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Gagal memuat tiket.');
    } finally {
      setLoading(false);
    }
  }, [scope, serviceFilter, filters]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  return (
    <AuthGuard requiredRole="agent">
      <DashboardLayout>
        <div className="space-y-6 slide-in">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 pb-4 border-b border-[#DCE1E7]">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#111827]">Daftar tiket</h2>
              <p className="text-sm text-[#4B5563] mt-1 tabular">
                {loading ? 'Memuat...' : `${total} tiket ditemukan`}
              </p>
            </div>
            <Link
              href="/dashboard/tickets/new"
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-md bg-[#0F3D6E] hover:bg-[#0B2E54] text-sm font-semibold text-white transition-colors"
            >
              <Plus className="w-4 h-4" /> Buat tiket
            </Link>
          </div>

          <div className="inline-flex bg-white border border-[#DCE1E7] p-1 rounded-lg self-start shadow-sm" role="tablist" aria-label="Cakupan tiket">
            {[
              { key: 'all' as const, label: 'Semua tiket' },
              { key: 'assigned' as const, label: 'Ditugaskan ke saya' },
              { key: 'mine' as const, label: 'Tiket saya' },
            ].map((s) => (
              <button
                key={s.key}
                type="button"
                role="tab"
                aria-selected={scope === s.key}
                onClick={() => setScope(s.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  scope === s.key
                    ? 'bg-[#0F3D6E] text-white font-semibold'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#DCE1E7] pb-3">
            <div className="flex overflow-x-auto gap-5" role="tablist">
              {[
                { key: '' as const, label: 'Semua' },
                { key: 'it' as const, label: 'IT Support' },
                { key: 'uiux' as const, label: 'UI / UX' },
                { key: 'dkv' as const, label: 'DKV (Design)' },
              ].map((tab) => (
                <button
                  key={tab.key || 'all'}
                  type="button"
                  role="tab"
                  aria-selected={serviceFilter === tab.key}
                  onClick={() => setServiceFilter(tab.key)}
                  className={`pb-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                    serviceFilter === tab.key
                      ? 'border-[#0F3D6E] text-[#0F3D6E] font-semibold'
                      : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <TicketFilters filters={filters} onChange={setFilters} />
          </div>

          {error && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FCA5A5] rounded-md text-sm text-[#B91C1C]">
              {error}
            </div>
          )}

          {loading ? (
            <ListSkeletonRows rows={5} />
          ) : tickets.length === 0 ? (
            <div className="bg-white border border-[#DCE1E7] rounded-lg py-16 text-center text-sm text-[#6B7280]">
              Belum ada tiket pada filter ini.
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="md:hidden space-y-2.5">
                {tickets.map((t) => (
                  <Link
                    key={t.id}
                    href={`/dashboard/tickets/${t.id}`}
                    className="block bg-white border border-[#DCE1E7] rounded-lg p-4 space-y-2 hover:border-[#0F3D6E]/40 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs tabular">
                      <span className="font-semibold text-[#0F3D6E]">{t.ticket_number}</span>
                      <span className="text-[#6B7280]">{timeAgo(t.created_at)}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#111827] line-clamp-2">{t.title}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-[#4B5563] tabular">
                        {t.queue_number ? `Antrean #${t.queue_number}` : 'Di luar antrean'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <PriorityBadge priority={t.priority} />
                        <TicketStatusBadge status={t.status} />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block bg-white border border-[#DCE1E7] rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F6F7F9] border-b border-[#DCE1E7]">
                      <tr>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Nomor</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Judul</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Antrean</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Prioritas</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Status</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563] hidden lg:table-cell">Dibuat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFF2F5]">
                      {tickets.map((t) => (
                        <tr key={t.id} className="hover:bg-[#F6F7F9] transition-colors">
                          <td className="px-4 py-3.5 text-xs font-semibold text-[#0F3D6E] tabular">
                            <Link href={`/dashboard/tickets/${t.id}`} className="hover:underline">
                              {t.ticket_number}
                            </Link>
                          </td>
                          <td className="px-4 py-3.5 text-sm text-[#111827] max-w-xs truncate">
                            <Link href={`/dashboard/tickets/${t.id}`} className="hover:text-[#0F3D6E]">
                              {t.title}
                            </Link>
                          </td>
                          <td className="px-4 py-3.5 text-xs font-semibold text-[#4B5563] tabular">
                            {t.queue_number ? `#${t.queue_number}` : '-'}
                          </td>
                          <td className="px-4 py-3.5"><PriorityBadge priority={t.priority} /></td>
                          <td className="px-4 py-3.5"><TicketStatusBadge status={t.status} /></td>
                          <td className="px-4 py-3.5 text-xs text-[#6B7280] hidden lg:table-cell">
                            {timeAgo(t.created_at)}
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
      </DashboardLayout>
    </AuthGuard>
  );
}

'use client';

import Link from 'next/link';
import { Ticket } from '@/lib/types';
import { TicketStatusBadge, PriorityBadge } from '@/components/ui/badges';
import { SlaCountdown } from '@/components/ui/sla-countdown';
import { timeAgo } from '@/lib/utils';
import { MessageSquare, Smartphone, Globe } from 'lucide-react';

interface TicketTableProps {
  tickets: Ticket[];
  basePath?: string;
}

export function TicketTable({ tickets, basePath = '/dashboard/tickets' }: TicketTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-[#DCE1E7] bg-white">
      <table className="w-full text-sm">
        <thead className="bg-[#F6F7F9] border-b border-[#DCE1E7]">
          <tr>
            <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Tiket</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563] hidden md:table-cell">Kategori</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Prioritas</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563]">Status</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563] hidden lg:table-cell">Penanggung jawab</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563] hidden xl:table-cell">SLA</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-[#4B5563] hidden sm:table-cell">Diperbarui</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EFF2F5]">
          {tickets.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-14 text-center text-[#6B7280] text-sm">
                Tidak ada tiket ditemukan.
              </td>
            </tr>
          ) : (
            tickets.map((ticket) => (
              <tr key={ticket.id} className="hover:bg-[#F6F7F9] transition-colors">
                <td className="px-4 py-3.5">
                  <Link href={`${basePath}/${ticket.id}`} className="block">
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5">
                        {ticket.source === 'whatsapp' ? (
                          <Smartphone className="w-3.5 h-3.5 text-[#047857]" />
                        ) : (
                          <Globe className="w-3.5 h-3.5 text-[#0F3D6E]" />
                        )}
                      </span>
                      <div>
                        <p className="font-medium text-[#111827] hover:text-[#0F3D6E] line-clamp-1 text-sm">
                          {ticket.title}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[#6B7280] tabular">
                          <span className="font-semibold text-[#0F3D6E]">{ticket.ticket_number}</span>
                          {(ticket.messages_count ?? 0) > 0 && (
                            <span className="inline-flex items-center gap-0.5">
                              <MessageSquare className="w-3 h-3" />
                              {ticket.messages_count}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                </td>
                <td className="px-4 py-3.5 text-xs text-[#4B5563] hidden md:table-cell">
                  {ticket.category?.name ?? '-'}
                </td>
                <td className="px-4 py-3.5"><PriorityBadge priority={ticket.priority} /></td>
                <td className="px-4 py-3.5"><TicketStatusBadge status={ticket.status} /></td>
                <td className="px-4 py-3.5 text-xs text-[#374151] hidden lg:table-cell">
                  {ticket.assigned_agent?.name ?? <span className="text-[#9CA3AF]">Belum ditugaskan</span>}
                </td>
                <td className="px-4 py-3.5 hidden xl:table-cell">
                  <SlaCountdown deadline={ticket.sla_deadline} status={ticket.status} />
                </td>
                <td className="px-4 py-3.5 text-xs text-[#6B7280] tabular hidden sm:table-cell" suppressHydrationWarning>
                  {timeAgo(ticket.updated_at)}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

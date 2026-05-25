'use client';
import Link from 'next/link';
import { Ticket } from '@/lib/types';
import { TicketStatusBadge, PriorityBadge } from '@/components/ui/badges';
import { SlaCountdown } from '@/components/ui/sla-countdown';
import { timeAgo } from '@/lib/utils';
import { MessageSquare, Smartphone, Globe, User } from 'lucide-react';

interface TicketTableProps {
  tickets: Ticket[];
  basePath?: string;
}

export function TicketTable({ tickets, basePath = '/dashboard/tickets' }: TicketTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#13181f]">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/[0.07]">
            <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Ticket</th>
            <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Category</th>
            <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Priority</th>
            <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Status</th>
            <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden lg:table-cell">Assigned</th>
            <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden xl:table-cell">SLA</th>
            <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden sm:table-cell">Updated</th>
          </tr>
        </thead>
        <tbody>
          {tickets.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-16 text-center text-slate-500 text-sm">
                No tickets found
              </td>
            </tr>
          ) : (
            tickets.map((ticket) => (
              <tr
                key={ticket.id}
                className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors group"
              >
                <td className="px-4 py-3.5">
                  <Link href={`${basePath}/${ticket.id}`} className="block">
                    <div className="flex items-start gap-2">
                      <div className="mt-0.5 text-slate-600">
                        {ticket.source === 'whatsapp'
                          ? <Smartphone className="w-3.5 h-3.5 text-emerald-500" />
                          : <Globe className="w-3.5 h-3.5 text-sky-500" />}
                      </div>
                      <div>
                        <p className="font-medium text-white group-hover:text-sky-400 transition-colors line-clamp-1 text-sm">
                          {ticket.title}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-slate-500 font-mono">{ticket.ticket_number}</span>
                          {(ticket.messages_count ?? 0) > 0 && (
                            <span className="flex items-center gap-0.5 text-[10px] text-slate-600">
                              <MessageSquare className="w-2.5 h-2.5" />
                              {ticket.messages_count}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                </td>
                <td className="px-4 py-3.5 hidden md:table-cell">
                  <span className="text-xs text-slate-400">{ticket.category?.name ?? '—'}</span>
                </td>
                <td className="px-4 py-3.5">
                  <PriorityBadge priority={ticket.priority} />
                </td>
                <td className="px-4 py-3.5">
                  <TicketStatusBadge status={ticket.status} />
                </td>
                <td className="px-4 py-3.5 hidden lg:table-cell">
                  {ticket.assigned_agent ? (
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-[9px] font-bold text-white flex-shrink-0">
                        {ticket.assigned_agent.name.charAt(0)}
                      </div>
                      <span className="text-xs text-slate-300 truncate max-w-[80px]">{ticket.assigned_agent.name}</span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-600 italic">Unassigned</span>
                  )}
                </td>
                <td className="px-4 py-3.5 hidden xl:table-cell">
                  <SlaCountdown deadline={ticket.sla_deadline} status={ticket.status} />
                </td>
                <td className="px-4 py-3.5 hidden sm:table-cell">
                  <span className="text-xs text-slate-500" suppressHydrationWarning>{timeAgo(ticket.updated_at)}</span>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

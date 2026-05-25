'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Zap, Plus, Ticket, Loader2 } from 'lucide-react';
import { TicketStatusBadge, PriorityBadge } from '@/components/ui/badges';
import { timeAgo } from '@/lib/utils';
import { useAuthStore } from '@/lib/store';
import { api } from '@/lib/api';
import { Ticket as TicketType, PaginatedResponse } from '@/lib/types';

export default function PortalPage() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const router = useRouter();
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    // If admin/agent accidentally lands on portal, redirect to dashboard
    if (user?.role === 'agent' || user?.role === 'admin') {
      router.replace('/dashboard');
      return;
    }
    api.tickets.list()
      .then((data) => setTickets((data as PaginatedResponse<TicketType>).data ?? []))
      .catch(() => setTickets([]))
      .finally(() => setLoading(false));
  }, [isAuthenticated, user, router]);

  if (!isAuthenticated || !user) return null;

  const handleLogout = async () => {
    try { await api.auth.logout(); } catch { /* ignore */ }
    logout();
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-[#0d1117] text-white">
      <header className="border-b border-white/[0.07] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-sm font-bold text-white">Delta IT Helpdesk</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">{user.name}</span>
          <Link
            href="/portal/tickets/new"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-500 hover:bg-sky-400 text-white text-xs font-medium rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New Ticket
          </Link>
          <button
            onClick={handleLogout}
            className="text-xs text-slate-600 hover:text-red-400 transition-colors px-2 py-1"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">My Tickets</h1>
          <p className="text-sm text-slate-500 mt-1">Track your IT support requests</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading your tickets...
          </div>
        ) : tickets.length === 0 ? (
          <div className="py-20 text-center">
            <Ticket className="w-12 h-12 text-slate-700 mx-auto mb-4" />
            <p className="text-slate-500 text-sm">You haven&apos;t submitted any tickets yet</p>
            <Link href="/portal/tickets/new">
              <button className="mt-4 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white text-sm rounded-lg transition-colors">
                Submit your first ticket
              </button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {tickets.map((ticket) => (
              <Link key={ticket.id} href={`/portal/tickets/${ticket.id}`}>
                <div className="bg-[#13181f] border border-white/[0.07] rounded-xl p-4 hover:border-sky-500/30 transition-colors cursor-pointer">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{ticket.title}</p>
                      <p className="text-xs font-mono text-slate-600 mt-0.5">{ticket.ticket_number}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <PriorityBadge priority={ticket.priority} />
                      <TicketStatusBadge status={ticket.status} />
                    </div>
                  </div>
                  <div className="flex items-center gap-4 mt-3">
                    <span className="text-xs text-slate-500">{ticket.category?.name}</span>
                    <span className="text-xs text-slate-600">·</span>
                    <span className="text-xs text-slate-500">
                      {ticket.assigned_agent ? `Assigned to ${ticket.assigned_agent.name}` : 'Unassigned'}
                    </span>
                    <span className="text-xs text-slate-600">·</span>
                    <span className="text-xs text-slate-500" suppressHydrationWarning>{timeAgo(ticket.updated_at)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

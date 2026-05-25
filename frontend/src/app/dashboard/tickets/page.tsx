'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthGuard } from '@/components/layout/auth-guard';
import { TicketTable } from '@/components/tickets/ticket-table';
import { TicketFilters } from '@/components/tickets/ticket-filters';
import { api } from '@/lib/api';
import { TicketStatus, TicketPriority, Ticket, PaginatedResponse } from '@/lib/types';
import { Plus, Loader2 } from 'lucide-react';

export default function TicketsPage() {
  const [filters, setFilters] = useState({
    status: '' as TicketStatus | '',
    priority: '' as TicketPriority | '',
    search: '',
  });
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {};
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.search) params.search = filters.search;
      const data = await api.tickets.list(params) as PaginatedResponse<Ticket>;
      setTickets(data.data);
      setTotal(data.total);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load tickets');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  return (
    <AuthGuard requiredRole="agent">
      <DashboardLayout>
        <div className="space-y-4 slide-in">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-white">All Tickets</h2>
              <p className="text-sm text-slate-500 mt-0.5">
                {loading ? 'Loading...' : `${total} tickets`}
              </p>
            </div>
            <Link
              href="/dashboard/tickets/new"
              id="new-ticket-btn"
              className="flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Ticket
            </Link>
          </div>

          <TicketFilters filters={filters} onChange={setFilters} />

          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-sm text-red-400">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-20 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin mr-2" />
              Loading tickets...
            </div>
          ) : (
            <TicketTable tickets={tickets} />
          )}
        </div>
      </DashboardLayout>
    </AuthGuard>
  );
}

'use client';
import { useState } from 'react';
import { TicketStatus, TicketPriority } from '@/lib/types';
import { Filter, X } from 'lucide-react';
import { STATUS_CONFIG, PRIORITY_CONFIG } from '@/lib/utils';

interface Filters {
  status: TicketStatus | '';
  priority: TicketPriority | '';
  search: string;
}

interface TicketFiltersProps {
  filters: Filters;
  onChange: (f: Filters) => void;
}

export function TicketFilters({ filters, onChange }: TicketFiltersProps) {
  const statuses: TicketStatus[] = ['open', 'in_progress', 'resolved', 'closed'];
  const priorities: TicketPriority[] = ['low', 'medium', 'high', 'critical'];

  const hasFilters = filters.status !== '' || filters.priority !== '' || filters.search !== '';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1.5 text-xs text-slate-500">
        <Filter className="w-3.5 h-3.5" />
        <span>Filter:</span>
      </div>

      {/* Status Filter */}
      <select
        id="filter-status"
        value={filters.status}
        onChange={(e) => onChange({ ...filters, status: e.target.value as TicketStatus | '' })}
        className="h-8 px-3 text-xs bg-white/5 border border-white/10 rounded-lg text-slate-300 focus:outline-none focus:ring-1 focus:ring-sky-500/50"
      >
        <option value="">All Status</option>
        {statuses.map((s) => (
          <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
        ))}
      </select>

      {/* Priority Filter */}
      <select
        id="filter-priority"
        value={filters.priority}
        onChange={(e) => onChange({ ...filters, priority: e.target.value as TicketPriority | '' })}
        className="h-8 px-3 text-xs bg-white/5 border border-white/10 rounded-lg text-slate-300 focus:outline-none focus:ring-1 focus:ring-sky-500/50"
      >
        <option value="">All Priority</option>
        {priorities.map((p) => (
          <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>
        ))}
      </select>

      {/* Search */}
      <input
        id="filter-search"
        type="text"
        placeholder="Search..."
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
        className="h-8 px-3 text-xs bg-white/5 border border-white/10 rounded-lg text-slate-300 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500/50 w-40"
      />

      {hasFilters && (
        <button
          onClick={() => onChange({ status: '', priority: '', search: '' })}
          className="flex items-center gap-1 h-8 px-2.5 text-xs text-slate-400 hover:text-white border border-white/10 rounded-lg hover:bg-white/5 transition-colors"
        >
          <X className="w-3 h-3" />
          Clear
        </button>
      )}
    </div>
  );
}

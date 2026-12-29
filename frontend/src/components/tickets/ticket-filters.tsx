'use client';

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
  const statuses: TicketStatus[] = ['open', 'queued', 'in_progress', 'waiting_info', 'in_review', 'resolved', 'closed'];
  const priorities: TicketPriority[] = ['low', 'medium', 'high', 'critical'];

  const hasFilters = filters.status !== '' || filters.priority !== '' || filters.search !== '';
  const fieldClass =
    'h-9 px-3 text-xs bg-white border border-[#DCE1E7] rounded-md text-[#111827] focus:outline-none focus:border-[#0F3D6E]';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1.5 text-xs text-[#6B7280]">
        <Filter className="w-3.5 h-3.5" />
        <span>Filter:</span>
      </div>

      <select
        id="filter-status"
        value={filters.status}
        onChange={(e) => onChange({ ...filters, status: e.target.value as TicketStatus | '' })}
        className={fieldClass}
      >
        <option value="">Semua status</option>
        {statuses.map((s) => (
          <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
        ))}
      </select>

      <select
        id="filter-priority"
        value={filters.priority}
        onChange={(e) => onChange({ ...filters, priority: e.target.value as TicketPriority | '' })}
        className={fieldClass}
      >
        <option value="">Semua prioritas</option>
        {priorities.map((p) => (
          <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>
        ))}
      </select>

      <input
        id="filter-search"
        type="text"
        placeholder="Cari tiket..."
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
        className={`${fieldClass} w-44 placeholder:text-[#9CA3AF]`}
      />

      {hasFilters && (
        <button
          onClick={() => onChange({ status: '', priority: '', search: '' })}
          className="inline-flex items-center gap-1 h-9 px-2.5 text-xs text-[#4B5563] hover:text-[#111827] border border-[#DCE1E7] rounded-md bg-white hover:bg-[#F6F7F9] transition-colors"
        >
          <X className="w-3 h-3" />
          Reset
        </button>
      )}
    </div>
  );
}

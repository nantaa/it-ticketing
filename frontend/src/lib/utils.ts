import { TicketStatus, TicketPriority } from './types';

export const STATUS_CONFIG: Record<TicketStatus, { label: string; color: string; bg: string; dot: string }> = {
  open: { label: 'Open', color: 'text-sky-400', bg: 'bg-sky-400/10 border border-sky-400/20', dot: 'bg-sky-400' },
  queued: { label: 'Queued', color: 'text-indigo-400', bg: 'bg-indigo-400/10 border border-indigo-400/20', dot: 'bg-indigo-400' },
  in_progress: { label: 'In Progress', color: 'text-amber-400', bg: 'bg-amber-400/10 border border-amber-400/20', dot: 'bg-amber-400' },
  waiting_info: { label: 'Waiting Info', color: 'text-purple-400', bg: 'bg-purple-400/10 border border-purple-400/20', dot: 'bg-purple-400' },
  in_review: { label: 'In Review', color: 'text-cyan-400', bg: 'bg-cyan-400/10 border border-cyan-400/20', dot: 'bg-cyan-400' },
  resolved: { label: 'Resolved', color: 'text-emerald-400', bg: 'bg-emerald-400/10 border border-emerald-400/20', dot: 'bg-emerald-400' },
  closed: { label: 'Closed', color: 'text-slate-400', bg: 'bg-slate-400/10 border border-slate-400/20', dot: 'bg-slate-400' },
};

export const PRIORITY_CONFIG: Record<TicketPriority, { label: string; color: string; bg: string; icon: string }> = {
  low: { label: 'Low', color: 'text-slate-400', bg: 'bg-slate-400/10 border border-slate-400/20', icon: '↓' },
  medium: { label: 'Medium', color: 'text-blue-400', bg: 'bg-blue-400/10 border border-blue-400/20', icon: '→' },
  high: { label: 'High', color: 'text-orange-400', bg: 'bg-orange-400/10 border border-orange-400/20', icon: '↑' },
  critical: { label: 'Critical', color: 'text-red-400', bg: 'bg-red-400/10 border border-red-400/20', icon: '⚡' },
};

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  return formatDate(dateStr);
}

export function getSlaStatus(deadline?: string): { label: string; color: string; minutes: number } {
  if (!deadline) return { label: 'No SLA', color: 'text-slate-500', minutes: 0 };
  const now = new Date();
  const end = new Date(deadline);
  const diffMs = end.getTime() - now.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 0) {
    return { label: `Breached ${Math.abs(diffMins)}m ago`, color: 'text-red-400', minutes: diffMins };
  }
  if (diffMins < 60) {
    return { label: `${diffMins}m left`, color: 'text-orange-400', minutes: diffMins };
  }
  const diffHours = Math.floor(diffMins / 60);
  return { label: `${diffHours}h ${diffMins % 60}m left`, color: 'text-emerald-400', minutes: diffMins };
}

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

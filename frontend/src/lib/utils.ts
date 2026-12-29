import { TicketStatus, TicketPriority } from './types';

export const STATUS_CONFIG: Record<TicketStatus, { label: string; color: string; bg: string; dot: string }> = {
  open: { label: 'Terbuka', color: 'text-sky-700', bg: 'bg-sky-50 border border-sky-200', dot: 'bg-sky-600' },
  queued: { label: 'Antrean', color: 'text-indigo-700', bg: 'bg-indigo-50 border border-indigo-200', dot: 'bg-indigo-600' },
  in_progress: { label: 'Dikerjakan', color: 'text-amber-700', bg: 'bg-amber-50 border border-amber-200', dot: 'bg-amber-600' },
  waiting_info: { label: 'Menunggu Info', color: 'text-purple-700', bg: 'bg-purple-50 border border-purple-200', dot: 'bg-purple-600' },
  in_review: { label: 'Review', color: 'text-cyan-700', bg: 'bg-cyan-50 border border-cyan-200', dot: 'bg-cyan-600' },
  resolved: { label: 'Selesai', color: 'text-emerald-700', bg: 'bg-emerald-50 border border-emerald-200', dot: 'bg-emerald-600' },
  closed: { label: 'Ditutup', color: 'text-slate-700', bg: 'bg-slate-100 border border-slate-200', dot: 'bg-slate-500' },
};

export const PRIORITY_CONFIG: Record<TicketPriority, { label: string; color: string; bg: string; icon: string }> = {
  low: { label: 'Rendah', color: 'text-slate-700', bg: 'bg-slate-100 border border-slate-200', icon: '↓' },
  medium: { label: 'Sedang', color: 'text-blue-700', bg: 'bg-blue-50 border border-blue-200', icon: '→' },
  high: { label: 'Tinggi', color: 'text-orange-700', bg: 'bg-orange-50 border border-orange-200', icon: '↑' },
  critical: { label: 'Prioritas Utama', color: 'text-red-700', bg: 'bg-red-50 border border-red-200', icon: '⚡' },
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

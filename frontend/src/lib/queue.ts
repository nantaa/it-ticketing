export type ServiceTrack = 'it' | 'uiux' | 'dkv';
export type PriorityLevel = 'low' | 'medium' | 'high' | 'critical';
export type TrackStatus =
  | 'open'
  | 'queued'
  | 'in_progress'
  | 'waiting_info'
  | 'in_review'
  | 'resolved'
  | 'closed';

export const ACTIVE_QUEUE_STATUSES: ReadonlySet<TrackStatus> = new Set([
  'open',
  'queued',
  'in_progress',
  'in_review',
]);

const PRIORITY_RANK: Record<PriorityLevel, number> = {
  critical: 1,
  high: 2,
  medium: 3,
  low: 4,
};

export function derivePriorityFromDepartment(
  departmentName?: string | null,
  configuredDefault: PriorityLevel = 'medium'
): PriorityLevel {
  const normalized = (departmentName ?? '').trim().toLowerCase();
  if (
    normalized.includes('management') ||
    normalized.includes('direksi') ||
    normalized.includes('executive')
  ) {
    return 'critical';
  }
  return configuredDefault;
}

export interface QueueableTicket {
  id: number;
  ticket_number: string;
  service_type: ServiceTrack;
  priority: PriorityLevel;
  status: TrackStatus;
  created_at: Date;
  started_at?: Date | null;
  requested_due_date?: string | null;
  turnaround_hours?: number;
  category_name?: string | null;
  description?: string;
}

export interface ComputedQueueTicket extends QueueableTicket {
  queue_number: number;
  estimated_start_at: string;
  estimated_completion_at: string;
}

export function computeQueueOrder(
  tickets: QueueableTicket[],
  serviceType: ServiceTrack,
  now: Date = new Date()
): ComputedQueueTicket[] {
  const active = tickets
    .filter((t) => t.service_type === serviceType && ACTIVE_QUEUE_STATUSES.has(t.status))
    .sort((a, b) => {
      const rankDiff = (PRIORITY_RANK[a.priority] ?? 5) - (PRIORITY_RANK[b.priority] ?? 5);
      if (rankDiff !== 0) return rankDiff;
      const timeDiff = a.created_at.getTime() - b.created_at.getTime();
      if (timeDiff !== 0) return timeDiff;
      return a.id - b.id;
    });

  let cursorMs = now.getTime();

  return active.map((ticket, index) => {
    const hours = ticket.turnaround_hours ?? 24;
    const startMs = ticket.started_at ? ticket.started_at.getTime() : cursorMs;
    const completionMs = startMs + hours * 3_600_000;
    cursorMs = completionMs;

    return {
      ...ticket,
      queue_number: index + 1,
      estimated_start_at: new Date(startMs).toISOString(),
      estimated_completion_at: new Date(completionMs).toISOString(),
    };
  });
}

export function toPublicQueueItems(items: ComputedQueueTicket[]) {
  return items.map((item) => ({
    id: item.id,
    ticket_number: item.ticket_number,
    service_type: item.service_type,
    category: item.category_name ?? null,
    priority: item.priority,
    status: item.status,
    queue_number: item.queue_number,
    tickets_ahead: Math.max(0, item.queue_number - 1),
    requested_due_date: item.requested_due_date ?? null,
    estimated_start_at: item.estimated_start_at,
    estimated_completion_at: item.estimated_completion_at,
    created_at: item.created_at.toISOString(),
  }));
}


import type { TicketPriority, TicketStatus } from './types';
import type { ServiceTrack } from './queue';

const VALID_SERVICES = new Set<ServiceTrack>(['it', 'uiux', 'dkv']);
const VALID_STATUSES = new Set<TicketStatus>([
  'open',
  'queued',
  'in_progress',
  'waiting_info',
  'in_review',
  'resolved',
  'closed',
]);
const VALID_PRIORITIES = new Set<TicketPriority>(['low', 'medium', 'high', 'critical']);

export function parsePositiveIntId(raw: string | undefined | null): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export type TicketListScope = 'all' | 'assigned' | 'mine';

export interface TicketListParams {
  serviceType: ServiceTrack | null;
  status: TicketStatus | null;
  priority: TicketPriority | null;
  scope: TicketListScope;
  search: string;
  page: number;
  perPage: number;
}

export function parseTicketListParams(params: URLSearchParams): TicketListParams {
  const rawService = params.get('service_type');
  const rawStatus = params.get('status');
  const rawPriority = params.get('priority');
  const rawScope = params.get('scope');
  const rawPage = Number(params.get('page') ?? '1');
  const rawPerPage = Number(params.get('per_page') ?? '25');
  const scope: TicketListScope =
    rawScope === 'assigned' || rawScope === 'mine' ? rawScope : 'all';

  return {
    serviceType:
      rawService && VALID_SERVICES.has(rawService as ServiceTrack)
        ? (rawService as ServiceTrack)
        : null,
    status:
      rawStatus && VALID_STATUSES.has(rawStatus as TicketStatus)
        ? (rawStatus as TicketStatus)
        : null,
    priority:
      rawPriority && VALID_PRIORITIES.has(rawPriority as TicketPriority)
        ? (rawPriority as TicketPriority)
        : null,
    scope,
    search: (params.get('search') ?? '').trim().slice(0, 120),
    page: Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1,
    perPage:
      Number.isFinite(rawPerPage) && rawPerPage >= 1
        ? Math.min(100, Math.floor(rawPerPage))
        : 25,
  };
}

export interface RawTicketRow {
  id: number;
  ticketNumber: string;
  title: string;
  description: string;
  categoryId: number | null;
  serviceType: ServiceTrack;
  priority: TicketPriority;
  status: TicketStatus;
  queueNumber: number | null;
  priorityOverrideReason: string | null;
  requestedDueDate: string | null;
  estimatedStartAt: Date | string | null;
  estimatedCompletionAt: Date | string | null;
  batchId?: string | null;
  scheduleMonth?: string | null;
  source: 'web' | 'whatsapp';
  userId: number;
  assignedAgentId: number | null;
  departmentId: number | null;
  deliverableUrl?: string | null;
  resolvedAt: Date | string | null;
  closedAt: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  category?: { id: number; name: string } | null;
  assignedAgent?: { id: number; name: string } | null;
  messagesCount?: number;
}

function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function serializeTicket(row: RawTicketRow) {
  return {
    id: row.id,
    ticket_number: row.ticketNumber,
    title: row.title,
    description: row.description,
    category_id: row.categoryId,
    category: row.category ?? null,
    service_type: row.serviceType,
    priority: row.priority,
    status: row.status,
    queue_number: row.queueNumber,
    priority_override_reason: row.priorityOverrideReason,
    requested_due_date: row.requestedDueDate,
    estimated_start_at: toIso(row.estimatedStartAt),
    estimated_completion_at: toIso(row.estimatedCompletionAt),
    batch_id: row.batchId ?? null,
    schedule_month: row.scheduleMonth ?? null,
    source: row.source,
    user_id: row.userId,
    assigned_agent_id: row.assignedAgentId,
    assigned_agent: row.assignedAgent ?? null,
    department_id: row.departmentId,
    deliverable_url: row.deliverableUrl ?? null,
    messages_count: row.messagesCount ?? 0,
    resolved_at: toIso(row.resolvedAt),
    closed_at: toIso(row.closedAt),
    created_at: toIso(row.createdAt) ?? '',
    updated_at: toIso(row.updatedAt) ?? '',
  };
}

export interface ReportTicketInput {
  priority: TicketPriority;
  status: TicketStatus;
  createdAt: Date;
  resolvedAt: Date | null;
}

export function computeReportMetrics(
  rows: ReportTicketInput[],
  slaResolutionMinutesByPriority: Map<TicketPriority, number>,
  now = new Date()
) {
  const todayStr = now.toISOString().slice(0, 10);
  let resolvedToday = 0;
  let totalResolutionHours = 0;
  let resolvedCountForAvg = 0;
  let slaBreaches = 0;

  for (const row of rows) {
    if (row.status === 'resolved' && row.resolvedAt) {
      if (row.resolvedAt.toISOString().slice(0, 10) === todayStr) {
        resolvedToday += 1;
      }
      const hours = (row.resolvedAt.getTime() - row.createdAt.getTime()) / 3_600_000;
      if (hours >= 0) {
        totalResolutionHours += hours;
        resolvedCountForAvg += 1;
      }
    }

    const limitMins = slaResolutionMinutesByPriority.get(row.priority);
    if (!limitMins || limitMins <= 0) continue;

    if (row.status === 'resolved' || row.status === 'closed') {
      if (row.resolvedAt) {
        const elapsedMins = (row.resolvedAt.getTime() - row.createdAt.getTime()) / 60_000;
        if (elapsedMins > limitMins) slaBreaches += 1;
      }
    } else {
      const elapsedMins = (now.getTime() - row.createdAt.getTime()) / 60_000;
      if (elapsedMins > limitMins) slaBreaches += 1;
    }
  }

  const avgResolutionHours =
    resolvedCountForAvg > 0
      ? Math.round((totalResolutionHours / resolvedCountForAvg) * 10) / 10
      : 0;

  return {
    resolvedToday,
    avgResolutionHours,
    slaBreaches,
  };
}


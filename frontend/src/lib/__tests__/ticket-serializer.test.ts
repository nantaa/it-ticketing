import { describe, expect, it } from 'vitest';
import {
  computeReportMetrics,
  parsePositiveIntId,
  parseTicketListParams,
  serializeTicket,
} from '../ticket-serializer';

describe('parsePositiveIntId', () => {
  it('accepts positive integer strings', () => {
    expect(parsePositiveIntId('1')).toBe(1);
    expect(parsePositiveIntId('42')).toBe(42);
  });

  it('rejects non-numeric, zero, negative, or float values', () => {
    expect(parsePositiveIntId('abc')).toBeNull();
    expect(parsePositiveIntId('0')).toBeNull();
    expect(parsePositiveIntId('-5')).toBeNull();
    expect(parsePositiveIntId('3.14')).toBeNull();
    expect(parsePositiveIntId('')).toBeNull();
  });
});

describe('parseTicketListParams', () => {
  it('parses valid filter and pagination params with safe defaults', () => {
    const url = new URL(
      'https://example.com/api/tickets?service_type=dkv&status=in_progress&priority=high&search=flyer&page=2&per_page=20'
    );
    expect(parseTicketListParams(url.searchParams)).toEqual({
      serviceType: 'dkv',
      status: 'in_progress',
      priority: 'high',
      scope: 'all',
      search: 'flyer',
      page: 2,
      perPage: 20,
    });
  });

  it('parses scope=assigned and scope=mine for agent ticket views', () => {
    expect(parseTicketListParams(new URL('https://example.com/api/tickets?scope=assigned').searchParams).scope).toBe('assigned');
    expect(parseTicketListParams(new URL('https://example.com/api/tickets?scope=mine').searchParams).scope).toBe('mine');
    expect(parseTicketListParams(new URL('https://example.com/api/tickets?scope=invalid').searchParams).scope).toBe('all');
  });

  it('clamps out-of-range page/per_page and ignores invalid enums', () => {
    const url = new URL(
      'https://example.com/api/tickets?service_type=hr&status=bogus&priority=mega&page=-1&per_page=999'
    );
    expect(parseTicketListParams(url.searchParams)).toEqual({
      serviceType: null,
      status: null,
      priority: null,
      scope: 'all',
      search: '',
      page: 1,
      perPage: 100,
    });
  });
});

describe('serializeTicket', () => {
  it('maps camelCase DB row and relations to canonical snake_case', () => {
    const createdAt = new Date('2027-01-10T08:00:00.000Z');
    const updatedAt = new Date('2027-01-10T09:30:00.000Z');
    const row = serializeTicket({
      id: 7,
      ticketNumber: 'DLT-123456-12',
      title: 'Flyer AK3U',
      description: 'Brief flyer',
      categoryId: 3,
      serviceType: 'dkv',
      priority: 'critical',
      status: 'queued',
      queueNumber: 1,
      priorityOverrideReason: null,
      requestedDueDate: '2027-01-15',
      estimatedStartAt: null,
      estimatedCompletionAt: null,
      batchId: null,
      scheduleMonth: '2027-01',
      source: 'web',
      userId: 2,
      assignedAgentId: 5,
      departmentId: 1,
      resolvedAt: null,
      closedAt: null,
      createdAt,
      updatedAt,
      category: { id: 3, name: 'Flyer K3' },
      assignedAgent: { id: 5, name: 'Rina' },
      messagesCount: 4,
    });

    expect(row.ticket_number).toBe('DLT-123456-12');
    expect(row.service_type).toBe('dkv');
    expect(row.queue_number).toBe(1);
    expect(row.schedule_month).toBe('2027-01');
    expect(row.created_at).toBe('2027-01-10T08:00:00.000Z');
    expect(row.updated_at).toBe('2027-01-10T09:30:00.000Z');
    expect(row.category).toEqual({ id: 3, name: 'Flyer K3' });
    expect(row.assigned_agent).toEqual({ id: 5, name: 'Rina' });
    expect(row.messages_count).toBe(4);
  });
});

describe('computeReportMetrics', () => {
  it('computes average resolution hours and SLA breaches accurately', () => {
    const now = new Date('2027-01-10T12:00:00.000Z');
    const metrics = computeReportMetrics(
      [
        {
          priority: 'high',
          status: 'resolved',
          createdAt: new Date('2027-01-10T08:00:00.000Z'),
          resolvedAt: new Date('2027-01-10T10:00:00.000Z'),
        },
        {
          priority: 'medium',
          status: 'resolved',
          createdAt: new Date('2027-01-10T06:00:00.000Z'),
          resolvedAt: new Date('2027-01-10T12:00:00.000Z'),
        },
        {
          priority: 'critical',
          status: 'in_progress',
          createdAt: new Date('2027-01-10T00:00:00.000Z'), // 12h open, SLA 4h (240m) -> breach
          resolvedAt: null,
        },
        {
          priority: 'low',
          status: 'open',
          createdAt: new Date('2027-01-10T11:00:00.000Z'), // 1h open -> ok
          resolvedAt: null,
        },
      ],
      new Map([
        ['critical', 240],
        ['high', 480],
        ['medium', 1440],
        ['low', 2880],
      ]),
      now
    );

    expect(metrics.avgResolutionHours).toBe(4);
    expect(metrics.slaBreaches).toBe(1);
    expect(metrics.resolvedToday).toBe(2);
  });
});


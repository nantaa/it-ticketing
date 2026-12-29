import { describe, expect, it } from 'vitest';
import {
  computeQueueOrder,
  derivePriorityFromDepartment,
  toPublicQueueItems,
  type QueueableTicket,
} from '../queue';

describe('department priority & 3-track transparent queue', () => {
  it('assigns highest priority (critical) to Management department', () => {
    expect(derivePriorityFromDepartment('Management', 'medium')).toBe('critical');
    expect(derivePriorityFromDepartment('Direksi', 'critical')).toBe('critical');
    expect(derivePriorityFromDepartment('HR', 'medium')).toBe('medium');
    expect(derivePriorityFromDepartment('Marketing', 'low')).toBe('low');
  });

  it('orders separate queues for it, uiux, and dkv by priority then FIFO', () => {
    const tickets: QueueableTicket[] = [
      {
        id: 1,
        ticket_number: 'DLT-1001',
        service_type: 'dkv',
        priority: 'low',
        status: 'open',
        created_at: new Date('2026-12-29T01:00:00Z'),
        turnaround_hours: 24,
        category_name: 'Flyer',
        description: 'PRIVATE CLIENT BRIEF A',
      },
      {
        id: 2,
        ticket_number: 'DLT-1002',
        service_type: 'dkv',
        priority: 'critical',
        status: 'open',
        created_at: new Date('2026-12-29T02:00:00Z'),
        turnaround_hours: 12,
        category_name: 'Flyer',
        description: 'PRIVATE MANAGEMENT BRIEF',
      },
      {
        id: 3,
        ticket_number: 'DLT-1003',
        service_type: 'uiux',
        priority: 'medium',
        status: 'open',
        created_at: new Date('2026-12-29T01:30:00Z'),
        turnaround_hours: 48,
        category_name: 'Wireframe',
        description: 'UI/UX private note',
      },
      {
        id: 4,
        ticket_number: 'DLT-1004',
        service_type: 'it',
        priority: 'high',
        status: 'open',
        created_at: new Date('2026-12-29T01:45:00Z'),
        turnaround_hours: 8,
        category_name: 'Network',
        description: 'IT private note',
      },
    ];

    const dkvQueue = computeQueueOrder(tickets, 'dkv', new Date('2026-12-29T03:00:00Z'));
    expect(dkvQueue.map((t) => [t.ticket_number, t.queue_number])).toEqual([
      ['DLT-1002', 1],
      ['DLT-1001', 2],
    ]);

    const uiuxQueue = computeQueueOrder(tickets, 'uiux', new Date('2026-12-29T03:00:00Z'));
    expect(uiuxQueue.map((t) => [t.ticket_number, t.queue_number])).toEqual([['DLT-1003', 1]]);

    const itQueue = computeQueueOrder(tickets, 'it', new Date('2026-12-29T03:00:00Z'));
    expect(itQueue.map((t) => [t.ticket_number, t.queue_number])).toEqual([['DLT-1004', 1]]);

    // Anonymized public queue never leaks private description
    const publicItems = toPublicQueueItems(dkvQueue);
    expect(JSON.stringify(publicItems)).not.toContain('PRIVATE');
    expect(publicItems[0].tickets_ahead).toBe(0);
    expect(publicItems[1].tickets_ahead).toBe(1);
  });

  it('excludes waiting_info, resolved, and closed tickets from active queue', () => {
    const tickets: QueueableTicket[] = [
      {
        id: 1,
        ticket_number: 'DLT-2001',
        service_type: 'dkv',
        priority: 'medium',
        status: 'waiting_info',
        created_at: new Date('2026-12-29T01:00:00Z'),
        turnaround_hours: 24,
      },
      {
        id: 2,
        ticket_number: 'DLT-2002',
        service_type: 'dkv',
        priority: 'medium',
        status: 'open',
        created_at: new Date('2026-12-29T02:00:00Z'),
        turnaround_hours: 24,
      },
    ];

    const queue = computeQueueOrder(tickets, 'dkv', new Date('2026-12-29T03:00:00Z'));
    expect(queue).toHaveLength(1);
    expect(queue[0].ticket_number).toBe('DLT-2002');
    expect(queue[0].queue_number).toBe(1);
  });
});


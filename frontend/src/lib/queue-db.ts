import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { categories, tickets } from '@/db/schema';
import {
  ACTIVE_QUEUE_STATUSES,
  computeQueueOrder,
  toPublicQueueItems,
  type ServiceTrack,
  type TrackStatus,
} from './queue';

export async function recomputeQueueInDb(serviceType: ServiceTrack) {
  const db = getDb();

  const rows = await db
    .select({
      id: tickets.id,
      ticketNumber: tickets.ticketNumber,
      serviceType: tickets.serviceType,
      priority: tickets.priority,
      status: tickets.status,
      createdAt: tickets.createdAt,
      startedAt: tickets.startedAt,
      requestedDueDate: tickets.requestedDueDate,
      turnaroundHours: categories.estimatedTurnaroundHours,
      categoryName: categories.name,
    })
    .from(tickets)
    .leftJoin(categories, eq(tickets.categoryId, categories.id))
    .where(eq(tickets.serviceType, serviceType));

  const computed = computeQueueOrder(
    rows.map((r) => ({
      id: r.id,
      ticket_number: r.ticketNumber,
      service_type: r.serviceType,
      priority: r.priority,
      status: r.status as TrackStatus,
      created_at: r.createdAt,
      started_at: r.startedAt,
      requested_due_date: r.requestedDueDate,
      turnaround_hours: r.turnaroundHours ?? 24,
      category_name: r.categoryName,
    })),
    serviceType
  );

  const activeIds = new Set(computed.map((c) => c.id));

  for (const row of rows) {
    if (!ACTIVE_QUEUE_STATUSES.has(row.status as TrackStatus) || !activeIds.has(row.id)) {
      await db
        .update(tickets)
        .set({
          queueNumber: null,
          estimatedStartAt: null,
          estimatedCompletionAt: null,
        })
        .where(eq(tickets.id, row.id));
    }
  }

  for (const item of computed) {
    await db
      .update(tickets)
      .set({
        queueNumber: item.queue_number,
        estimatedStartAt: new Date(item.estimated_start_at),
        estimatedCompletionAt: new Date(item.estimated_completion_at),
      })
      .where(eq(tickets.id, item.id));
  }

  return toPublicQueueItems(computed);
}


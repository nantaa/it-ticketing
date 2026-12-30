import { desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import {
  categories,
  departments,
  ticketAttachments,
  ticketBriefs,
  ticketLogs,
  tickets,
  users,
} from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { recomputeQueueInDb } from '@/lib/queue-db';
import { canDeleteTicket, canUpdateTicket, canViewTicket } from '@/lib/ticket-access';
import { parsePositiveIntId, serializeTicket } from '@/lib/ticket-serializer';

const updateTicketSchema = z.object({
  title: z.string().min(2).max(255).optional(),
  description: z.string().min(1).optional(),
  category_id: z.number().int().positive().nullable().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });

  const { id } = await context.params;
  const ticketId = parsePositiveIntId(id);
  if (!ticketId) {
    return NextResponse.json({ message: 'Invalid ticket ID.' }, { status: 400 });
  }

  const db = getDb();
  const [ticket] = await db.select().from(tickets).where(eq(tickets.id, ticketId)).limit(1);
  if (!ticket) return NextResponse.json({ message: 'Ticket not found.' }, { status: 404 });

  if (!canViewTicket({ id: me.id, role: me.role }, ticket.userId)) {
    return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });
  }

  const [owner] = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role })
    .from(users)
    .where(eq(users.id, ticket.userId))
    .limit(1);

  const agent = ticket.assignedAgentId
    ? (
        await db
          .select({ id: users.id, name: users.name, email: users.email, role: users.role })
          .from(users)
          .where(eq(users.id, ticket.assignedAgentId))
          .limit(1)
      )[0] ?? null
    : null;

  const category = ticket.categoryId
    ? (await db.select().from(categories).where(eq(categories.id, ticket.categoryId)).limit(1))[0] ?? null
    : null;

  const department = ticket.departmentId
    ? (await db.select().from(departments).where(eq(departments.id, ticket.departmentId)).limit(1))[0] ?? null
    : null;

  const [brief] = await db
    .select()
    .from(ticketBriefs)
    .where(eq(ticketBriefs.ticketId, ticket.id))
    .limit(1);

  const attachments = await db
    .select()
    .from(ticketAttachments)
    .where(eq(ticketAttachments.ticketId, ticket.id));

  const logs = await db
    .select()
    .from(ticketLogs)
    .where(eq(ticketLogs.ticketId, ticket.id))
    .orderBy(desc(ticketLogs.createdAt));

  return NextResponse.json({
    id: ticket.id,
    ticket_number: ticket.ticketNumber,
    title: ticket.title,
    description: ticket.description,
    category_id: ticket.categoryId,
    category,
    service_type: ticket.serviceType,
    priority: ticket.priority,
    status: ticket.status,
    queue_number: ticket.queueNumber,
    priority_override_reason: ticket.priorityOverrideReason,
    requested_due_date: ticket.requestedDueDate,
    estimated_start_at: ticket.estimatedStartAt,
    estimated_completion_at: ticket.estimatedCompletionAt,
    batch_id: ticket.batchId,
    schedule_month: ticket.scheduleMonth,
    source: ticket.source,
    user_id: ticket.userId,
    user: owner ?? null,
    assigned_agent_id: ticket.assignedAgentId,
    assigned_agent: agent,
    department_id: ticket.departmentId,
    department,
    deliverable_url: ticket.deliverableUrl ?? null,
    brief: brief ?? null,
    attachments,
    logs,
    resolved_at: ticket.resolvedAt,
    closed_at: ticket.closedAt,
    created_at: ticket.createdAt,
    updated_at: ticket.updatedAt,
  });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });
  if (!canUpdateTicket(me.role)) {
    return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });
  }

  const { id } = await context.params;
  const ticketId = parsePositiveIntId(id);
  if (!ticketId) {
    return NextResponse.json({ message: 'Invalid ticket ID.' }, { status: 400 });
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (body && 'priority' in body) {
    return NextResponse.json(
      { message: 'Gunakan /api/tickets/[id]/reorder dengan alasan wajib untuk mengubah prioritas.' },
      { status: 422 }
    );
  }
  const parsed = updateTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: 'Invalid update payload.' }, { status: 422 });
  }

  const db = getDb();
  const updates: Partial<typeof tickets.$inferInsert> = { updatedAt: new Date() };
  if (parsed.data.title !== undefined) updates.title = parsed.data.title;
  if (parsed.data.description !== undefined) updates.description = parsed.data.description;
  if (parsed.data.category_id !== undefined) updates.categoryId = parsed.data.category_id;

  const [updated] = await db
    .update(tickets)
    .set(updates)
    .where(eq(tickets.id, ticketId))
    .returning();
  if (!updated) return NextResponse.json({ message: 'Ticket not found.' }, { status: 404 });

  await recomputeQueueInDb(updated.serviceType);
  return NextResponse.json(serializeTicket(updated));
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });
  if (!canDeleteTicket(me.role)) {
    return NextResponse.json({ message: 'Admin only.' }, { status: 403 });
  }

  const { id } = await context.params;
  const ticketId = parsePositiveIntId(id);
  if (!ticketId) {
    return NextResponse.json({ message: 'Invalid ticket ID.' }, { status: 400 });
  }
  const db = getDb();
  const [deleted] = await db.delete(tickets).where(eq(tickets.id, ticketId)).returning();
  if (!deleted) return NextResponse.json({ message: 'Ticket not found.' }, { status: 404 });

  await recomputeQueueInDb(deleted.serviceType);
  return NextResponse.json({ message: 'Ticket deleted.', id: deleted.id });
}


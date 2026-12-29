import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { ticketLogs, tickets, users } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { notifyUser } from '@/lib/notifications';
import { recomputeQueueInDb } from '@/lib/queue-db';
import { canUpdateTicket } from '@/lib/ticket-access';
import { parsePositiveIntId, serializeTicket } from '@/lib/ticket-serializer';

const assignSchema = z.object({
  agent_id: z.number().int().positive(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });
  if (!canUpdateTicket(me.role)) {
    return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = assignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: 'agent_id wajib diisi.' }, { status: 422 });
  }

  const { id } = await context.params;
  const ticketId = parsePositiveIntId(id);
  if (!ticketId) {
    return NextResponse.json({ message: 'Invalid ticket ID.' }, { status: 400 });
  }
  const db = getDb();

  const [ticket] = await db.select().from(tickets).where(eq(tickets.id, ticketId)).limit(1);
  if (!ticket) return NextResponse.json({ message: 'Ticket not found.' }, { status: 404 });

  const [agent] = await db
    .select({ id: users.id, name: users.name, role: users.role })
    .from(users)
    .where(eq(users.id, parsed.data.agent_id))
    .limit(1);
  if (!agent) return NextResponse.json({ message: 'Agent not found.' }, { status: 404 });

  const nextStatus = ticket.status === 'open' ? 'in_progress' : ticket.status;
  await db
    .update(tickets)
    .set({
      assignedAgentId: agent.id,
      status: nextStatus,
      startedAt: ticket.startedAt ?? new Date(),
      updatedAt: new Date(),
    })
    .where(eq(tickets.id, ticketId));

  await db.insert(ticketLogs).values({
    ticketId,
    actorId: me.id,
    action: 'assigned',
    fromValue: ticket.assignedAgentId ? String(ticket.assignedAgentId) : null,
    toValue: String(agent.id),
    note: `Assigned to ${agent.name}`,
  });

  await recomputeQueueInDb(ticket.serviceType);
  const [fresh] = await db.select().from(tickets).where(eq(tickets.id, ticketId)).limit(1);

  if (agent.id !== me.id) {
    await notifyUser({
      userId: agent.id,
      ticketId: ticket.id,
      title: `Tiket ditugaskan: ${ticket.ticketNumber}`,
      body: `${me.name} menugaskan tiket "${ticket.title}" kepada Anda.`,
      type: 'assigned',
    });
  }
  await notifyUser({
    userId: ticket.userId,
    ticketId: ticket.id,
    title: `Tiket ${ticket.ticketNumber} ditangani`,
    body: `${agent.name} ditugaskan untuk menangani permintaan Anda.`,
    type: 'assigned',
  });

  return NextResponse.json(serializeTicket(fresh));
}


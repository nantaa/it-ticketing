import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { ticketLogs, tickets } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { notifyUser } from '@/lib/notifications';
import { recomputeQueueInDb } from '@/lib/queue-db';
import { parsePositiveIntId, serializeTicket } from '@/lib/ticket-serializer';

const statusSchema = z.object({
  status: z.enum([
    'open',
    'queued',
    'in_progress',
    'waiting_info',
    'in_review',
    'resolved',
    'closed',
  ]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });
  if (user.role === 'user') return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });

  const body = await request.json().catch(() => null);
  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: 'Status tidak valid.' }, { status: 422 });
  }

  const { id } = await context.params;
  const ticketId = parsePositiveIntId(id);
  if (!ticketId) {
    return NextResponse.json({ message: 'Invalid ticket ID.' }, { status: 400 });
  }
  const db = getDb();

  const [ticket] = await db.select().from(tickets).where(eq(tickets.id, ticketId)).limit(1);
  if (!ticket) return NextResponse.json({ message: 'Ticket not found.' }, { status: 404 });

  const now = new Date();
  const updates: Partial<typeof tickets.$inferInsert> = {
    status: parsed.data.status,
    updatedAt: now,
  };
  if (parsed.data.status === 'resolved') updates.resolvedAt = now;
  if (parsed.data.status === 'closed') updates.closedAt = now;
  if (parsed.data.status === 'in_progress' && !ticket.startedAt) updates.startedAt = now;

  await db.update(tickets).set(updates).where(eq(tickets.id, ticketId));
  await db.insert(ticketLogs).values({
    ticketId,
    actorId: user.id,
    action: 'status_changed',
    fromValue: ticket.status,
    toValue: parsed.data.status,
  });

  await recomputeQueueInDb(ticket.serviceType);
  const [fresh] = await db.select().from(tickets).where(eq(tickets.id, ticketId)).limit(1);

  if (ticket.status !== parsed.data.status) {
    await notifyUser({
      userId: ticket.userId,
      ticketId: ticket.id,
      title: `Status tiket ${ticket.ticketNumber} berubah`,
      body: `Status diperbarui dari ${ticket.status} menjadi ${parsed.data.status}.`,
      type: 'status_changed',
    });
  }

  return NextResponse.json(serializeTicket(fresh));
}


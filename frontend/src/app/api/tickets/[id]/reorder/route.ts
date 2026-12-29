import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { ticketLogs, tickets } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { notifyUser } from '@/lib/notifications';
import { recomputeQueueInDb } from '@/lib/queue-db';
import { parsePositiveIntId, serializeTicket } from '@/lib/ticket-serializer';

const reorderSchema = z.object({
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  reason: z.string().min(5, 'Alasan override minimal 5 karakter.').max(500),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });
  if (user.role === 'user') return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });

  const body = await request.json().catch(() => null);
  const parsed = reorderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: 'Validasi gagal.', errors: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const { id } = await context.params;
  const ticketId = parsePositiveIntId(id);
  if (!ticketId) {
    return NextResponse.json({ message: 'Invalid ticket ID.' }, { status: 400 });
  }
  const db = getDb();

  const [ticket] = await db.select().from(tickets).where(eq(tickets.id, ticketId)).limit(1);
  if (!ticket) return NextResponse.json({ message: 'Ticket not found.' }, { status: 404 });

  await db
    .update(tickets)
    .set({
      priority: parsed.data.priority,
      priorityOverrideReason: parsed.data.reason,
      updatedAt: new Date(),
    })
    .where(eq(tickets.id, ticketId));

  await db.insert(ticketLogs).values({
    ticketId,
    actorId: user.id,
    action: 'priority_override',
    fromValue: ticket.priority,
    toValue: parsed.data.priority,
    note: parsed.data.reason,
  });

  await recomputeQueueInDb(ticket.serviceType);
  const [fresh] = await db.select().from(tickets).where(eq(tickets.id, ticketId)).limit(1);

  await notifyUser({
    userId: ticket.userId,
    ticketId: ticket.id,
    title: `Prioritas tiket ${ticket.ticketNumber} disesuaikan`,
    body: `Prioritas diubah menjadi ${parsed.data.priority}. Alasan: ${parsed.data.reason}`,
    type: 'priority_override',
  });

  return NextResponse.json(serializeTicket(fresh));
}


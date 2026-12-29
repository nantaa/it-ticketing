import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { ticketBriefs, tickets } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { parsePositiveIntId } from '@/lib/ticket-serializer';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });

  const { id } = await context.params;
  const ticketId = parsePositiveIntId(id);
  if (!ticketId) {
    return NextResponse.json({ message: 'Invalid ticket ID.' }, { status: 400 });
  }
  const db = getDb();

  const [ticket] = await db.select().from(tickets).where(eq(tickets.id, ticketId)).limit(1);
  if (!ticket) return NextResponse.json({ message: 'Ticket not found.' }, { status: 404 });

  if (user.role === 'user' && ticket.userId !== user.id) {
    return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });
  }

  const [brief] = await db
    .select()
    .from(ticketBriefs)
    .where(eq(ticketBriefs.ticketId, ticketId))
    .limit(1);

  if (!brief) return NextResponse.json({ message: 'Brief not found.' }, { status: 404 });
  return NextResponse.json(brief);
}


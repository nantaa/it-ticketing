import { asc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { ticketMessages, tickets, users } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { notifyStaff, notifyUser } from '@/lib/notifications';
import {
  canPostInternalNote,
  canViewTicket,
  filterVisibleMessages,
} from '@/lib/ticket-access';
import { parsePositiveIntId } from '@/lib/ticket-serializer';

const messageSchema = z.object({
  body: z.string().min(1).max(5000),
  is_internal: z.boolean().optional().default(false),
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

  const rows = await db
    .select({
      id: ticketMessages.id,
      ticketId: ticketMessages.ticketId,
      senderId: ticketMessages.senderId,
      senderName: users.name,
      senderRole: users.role,
      senderType: ticketMessages.senderType,
      body: ticketMessages.body,
      isInternal: ticketMessages.isInternal,
      source: ticketMessages.source,
      createdAt: ticketMessages.createdAt,
      updatedAt: ticketMessages.updatedAt,
    })
    .from(ticketMessages)
    .leftJoin(users, eq(ticketMessages.senderId, users.id))
    .where(eq(ticketMessages.ticketId, ticketId))
    .orderBy(asc(ticketMessages.createdAt));

  const visible = filterVisibleMessages(rows, me.role).map((r) => ({
    id: r.id,
    ticket_id: r.ticketId,
    sender_id: r.senderId,
    sender: r.senderId
      ? { id: r.senderId, name: r.senderName ?? 'User', role: r.senderRole ?? 'user' }
      : null,
    sender_type: r.senderType,
    body: r.body,
    is_internal: r.isInternal,
    source: r.source,
    created_at: r.createdAt,
    updated_at: r.updatedAt,
  }));

  return NextResponse.json({ data: visible });
}

export async function POST(
  request: Request,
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

  const body = await request.json().catch(() => null);
  const parsed = messageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: 'Pesan tidak boleh kosong.' }, { status: 422 });
  }

  if (parsed.data.is_internal && !canPostInternalNote(me.role)) {
    return NextResponse.json({ message: 'Forbidden: internal note is agent/admin only.' }, { status: 403 });
  }

  const senderType = me.role === 'user' ? 'user' : 'agent';
  const [created] = await db
    .insert(ticketMessages)
    .values({
      ticketId,
      senderId: me.id,
      senderType,
      body: parsed.data.body.trim(),
      isInternal: parsed.data.is_internal,
      source: 'web',
    })
    .returning();

  if (!parsed.data.is_internal) {
    if (me.role === 'user') {
      if (ticket.assignedAgentId) {
        await notifyUser({
          userId: ticket.assignedAgentId,
          ticketId: ticket.id,
          title: `Balasan baru di ${ticket.ticketNumber}`,
          body: `${me.name}: ${parsed.data.body.trim().slice(0, 120)}`,
          type: 'reply',
        });
      } else {
        await notifyStaff(
          {
            ticketId: ticket.id,
            title: `Balasan baru di ${ticket.ticketNumber}`,
            body: `${me.name}: ${parsed.data.body.trim().slice(0, 120)}`,
            type: 'reply',
          },
          me.id
        );
      }
    } else if (ticket.userId !== me.id) {
      await notifyUser({
        userId: ticket.userId,
        ticketId: ticket.id,
        title: `Balasan tim di ${ticket.ticketNumber}`,
        body: `${me.name}: ${parsed.data.body.trim().slice(0, 120)}`,
        type: 'reply',
      });
    }
  }

  return NextResponse.json(
    {
      id: created.id,
      ticket_id: created.ticketId,
      sender_id: created.senderId,
      sender: { id: me.id, name: me.name, role: me.role },
      sender_type: created.senderType,
      body: created.body,
      is_internal: created.isInternal,
      source: created.source,
      created_at: created.createdAt,
      updated_at: created.updatedAt,
    },
    { status: 201 }
  );
}


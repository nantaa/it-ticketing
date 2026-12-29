import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { notifications } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { parsePositiveIntId } from '@/lib/ticket-serializer';

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });

  const { id } = await context.params;
  const notificationId = parsePositiveIntId(id);
  if (!notificationId) {
    return NextResponse.json({ message: 'Invalid notification ID.' }, { status: 400 });
  }

  const db = getDb();
  await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.id, notificationId), eq(notifications.userId, user.id)));

  return NextResponse.json({ ok: true });
}

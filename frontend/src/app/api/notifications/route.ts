import { desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { notifications } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });

  const db = getDb();
  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(30);

  const unreadCount = rows.filter((r) => !r.isRead).length;
  return NextResponse.json({
    data: rows.map((r) => ({
      id: r.id,
      user_id: r.userId,
      ticket_id: r.ticketId,
      title: r.title,
      body: r.body,
      type: r.type,
      is_read: r.isRead,
      created_at: r.createdAt.toISOString(),
    })),
    unread_count: unreadCount,
  });
}

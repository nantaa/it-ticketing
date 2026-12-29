import { inArray } from 'drizzle-orm';
import { getDb } from '@/db';
import { notifications, users } from '@/db/schema';

interface NotifyInput {
  userId: number;
  ticketId?: number | null;
  title: string;
  body: string;
  type?: string;
}

export async function notifyUser(input: NotifyInput) {
  try {
    const db = getDb();
    await db.insert(notifications).values({
      userId: input.userId,
      ticketId: input.ticketId ?? null,
      title: input.title.slice(0, 160),
      body: input.body,
      type: input.type ?? 'ticket',
    });
  } catch {
    // Notification persistence must never block primary ticket workflow
  }
}

export async function notifyStaff(input: Omit<NotifyInput, 'userId'>, excludeUserId?: number) {
  try {
    const db = getDb();
    const staff = await db
      .select({ id: users.id })
      .from(users)
      .where(inArray(users.role, ['agent', 'admin']));

    const rows = staff
      .filter((s) => s.id !== excludeUserId)
      .map((s) => ({
        userId: s.id,
        ticketId: input.ticketId ?? null,
        title: input.title.slice(0, 160),
        body: input.body,
        type: input.type ?? 'ticket',
      }));

    if (rows.length > 0) {
      await db.insert(notifications).values(rows);
    }
  } catch {
    // Notification persistence must never block primary ticket workflow
  }
}


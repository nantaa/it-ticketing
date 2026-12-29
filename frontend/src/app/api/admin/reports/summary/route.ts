import { desc } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { tickets } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });
  if (user.role === 'user') return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });

  const db = getDb();
  const all = await db.select().from(tickets).orderBy(desc(tickets.createdAt));

  const todayStr = new Date().toISOString().slice(0, 10);
  const byPriority = { low: 0, medium: 0, high: 0, critical: 0 };
  const byStatus = { open: 0, in_progress: 0, resolved: 0, closed: 0 };

  let resolvedToday = 0;

  for (const t of all) {
    byPriority[t.priority] = (byPriority[t.priority] ?? 0) + 1;
    if (t.status === 'open' || t.status === 'queued') byStatus.open += 1;
    else if (t.status === 'in_progress' || t.status === 'in_review' || t.status === 'waiting_info') {
      byStatus.in_progress += 1;
    } else if (t.status === 'resolved') {
      byStatus.resolved += 1;
      if (t.resolvedAt && t.resolvedAt.toISOString().slice(0, 10) === todayStr) {
        resolvedToday += 1;
      }
    } else if (t.status === 'closed') {
      byStatus.closed += 1;
    }
  }

  return NextResponse.json({
    total_tickets: all.length,
    open_tickets: byStatus.open,
    in_progress_tickets: byStatus.in_progress,
    resolved_today: resolvedToday,
    avg_resolution_hours: 0,
    sla_breaches: 0,
    tickets_by_priority: byPriority,
    tickets_by_status: byStatus,
    recent_tickets: all.slice(0, 5),
  });
}


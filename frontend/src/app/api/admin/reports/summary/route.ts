import { desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { slaRules, tickets } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { computeReportMetrics, serializeTicket } from '@/lib/ticket-serializer';
import type { TicketPriority } from '@/lib/types';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });
  if (user.role === 'user') return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });

  const db = getDb();
  const [all, rules] = await Promise.all([
    db.select().from(tickets).orderBy(desc(tickets.createdAt)),
    db.select().from(slaRules).where(eq(slaRules.isActive, true)),
  ]);

  const byPriority = { low: 0, medium: 0, high: 0, critical: 0 };
  const byStatus = { open: 0, in_progress: 0, resolved: 0, closed: 0 };

  for (const t of all) {
    byPriority[t.priority] = (byPriority[t.priority] ?? 0) + 1;
    if (t.status === 'open' || t.status === 'queued') byStatus.open += 1;
    else if (t.status === 'in_progress' || t.status === 'in_review' || t.status === 'waiting_info') {
      byStatus.in_progress += 1;
    } else if (t.status === 'resolved') {
      byStatus.resolved += 1;
    } else if (t.status === 'closed') {
      byStatus.closed += 1;
    }
  }

  const slaMap = new Map<TicketPriority, number>(
    rules.map((r) => [r.priority as TicketPriority, r.resolutionTimeMinutes])
  );
  const metrics = computeReportMetrics(
    all.map((t) => ({
      priority: t.priority,
      status: t.status,
      createdAt: t.createdAt,
      resolvedAt: t.resolvedAt,
    })),
    slaMap
  );

  return NextResponse.json({
    total_tickets: all.length,
    open_tickets: byStatus.open,
    in_progress_tickets: byStatus.in_progress,
    resolved_today: metrics.resolvedToday,
    avg_resolution_hours: metrics.avgResolutionHours,
    sla_breaches: metrics.slaBreaches,
    tickets_by_priority: byPriority,
    tickets_by_status: byStatus,
    recent_tickets: all.slice(0, 5).map((t) => serializeTicket(t)),
  });
}

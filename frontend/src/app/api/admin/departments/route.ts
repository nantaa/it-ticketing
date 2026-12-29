import { asc } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { departments } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });

  const db = getDb();
  const rows = await db
    .select({
      id: departments.id,
      name: departments.name,
      default_priority: departments.defaultPriority,
      priority_rank: departments.priorityRank,
    })
    .from(departments)
    .orderBy(asc(departments.priorityRank), asc(departments.name));

  return NextResponse.json({ data: rows });
}


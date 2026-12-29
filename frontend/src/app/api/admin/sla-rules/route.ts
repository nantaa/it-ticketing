import { asc } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { slaRules } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });
  if (user.role === 'user') return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });

  const db = getDb();
  const rows = await db.select().from(slaRules).orderBy(asc(slaRules.id));

  return NextResponse.json({ data: rows });
}


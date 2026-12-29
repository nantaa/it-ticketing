import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { briefTemplates } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });

  const { slug } = await context.params;
  const db = getDb();
  const rows = await db
    .select()
    .from(briefTemplates)
    .where(and(eq(briefTemplates.slug, slug), eq(briefTemplates.isActive, true)))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json({ message: 'Template not found.' }, { status: 404 });
  }
  return NextResponse.json(rows[0]);
}


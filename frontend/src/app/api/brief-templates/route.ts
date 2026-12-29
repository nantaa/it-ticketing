import { and, asc, eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { briefTemplates } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });

  const serviceType = request.nextUrl.searchParams.get('service_type');
  const db = getDb();

  const whereClause =
    serviceType === 'it' || serviceType === 'uiux' || serviceType === 'dkv'
      ? and(eq(briefTemplates.isActive, true), eq(briefTemplates.serviceType, serviceType))
      : eq(briefTemplates.isActive, true);

  const templates = await db
    .select()
    .from(briefTemplates)
    .where(whereClause)
    .orderBy(asc(briefTemplates.name));

  return NextResponse.json(templates);
}


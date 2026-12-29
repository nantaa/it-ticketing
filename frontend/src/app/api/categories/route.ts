import { asc, eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { categories } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });

  const serviceType = request.nextUrl.searchParams.get('service_type');
  const db = getDb();

  const rows =
    serviceType === 'it' || serviceType === 'uiux' || serviceType === 'dkv'
      ? await db
          .select()
          .from(categories)
          .where(eq(categories.serviceType, serviceType))
          .orderBy(asc(categories.name))
      : await db.select().from(categories).orderBy(asc(categories.serviceType), asc(categories.name));

  return NextResponse.json(rows);
}


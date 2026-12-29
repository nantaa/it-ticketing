import { asc } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { categories } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });

  const db = getDb();
  const rows = await db
    .select({
      id: categories.id,
      name: categories.name,
      description: categories.description,
      service_type: categories.serviceType,
      estimated_turnaround_hours: categories.estimatedTurnaroundHours,
      default_brief_template_id: categories.defaultBriefTemplateId,
      created_at: categories.createdAt,
      updated_at: categories.updatedAt,
    })
    .from(categories)
    .orderBy(asc(categories.serviceType), asc(categories.name));

  return NextResponse.json({ data: rows });
}

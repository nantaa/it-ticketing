import { asc } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { categories } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

const createCategorySchema = z.object({
  name: z.string().min(2).max(160),
  description: z.string().max(500).nullable().optional(),
  service_type: z.enum(['it', 'uiux', 'dkv']).default('it'),
  estimated_turnaround_hours: z.number().int().min(1).max(720).default(24),
});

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

export async function POST(request: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });
  if (me.role !== 'admin') return NextResponse.json({ message: 'Admin only.' }, { status: 403 });

  const body = await request.json().catch(() => null);
  const parsed = createCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: 'Invalid category data.', errors: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const db = getDb();
  const [created] = await db
    .insert(categories)
    .values({
      name: parsed.data.name.trim(),
      description: parsed.data.description ?? null,
      serviceType: parsed.data.service_type,
      estimatedTurnaroundHours: parsed.data.estimated_turnaround_hours,
    })
    .returning({
      id: categories.id,
      name: categories.name,
      description: categories.description,
      service_type: categories.serviceType,
      estimated_turnaround_hours: categories.estimatedTurnaroundHours,
      created_at: categories.createdAt,
    });

  return NextResponse.json(created, { status: 201 });
}

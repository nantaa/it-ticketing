import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { categories } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

const updateCategorySchema = z.object({
  name: z.string().min(2).max(160).optional(),
  description: z.string().max(500).nullable().optional(),
  service_type: z.enum(['it', 'uiux', 'dkv']).optional(),
  estimated_turnaround_hours: z.number().int().min(1).max(720).optional(),
});

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });
  if (me.role !== 'admin') return NextResponse.json({ message: 'Admin only.' }, { status: 403 });

  const { id } = await context.params;
  const targetId = Number(id);
  const body = await request.json().catch(() => null);
  const parsed = updateCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: 'Invalid category data.' }, { status: 422 });
  }

  const db = getDb();
  const updates: Partial<typeof categories.$inferInsert> = { updatedAt: new Date() };
  if (parsed.data.name !== undefined) updates.name = parsed.data.name.trim();
  if (parsed.data.description !== undefined) updates.description = parsed.data.description;
  if (parsed.data.service_type !== undefined) updates.serviceType = parsed.data.service_type;
  if (parsed.data.estimated_turnaround_hours !== undefined) {
    updates.estimatedTurnaroundHours = parsed.data.estimated_turnaround_hours;
  }

  const [updated] = await db
    .update(categories)
    .set(updates)
    .where(eq(categories.id, targetId))
    .returning();
  if (!updated) return NextResponse.json({ message: 'Category not found.' }, { status: 404 });

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });
  if (me.role !== 'admin') return NextResponse.json({ message: 'Admin only.' }, { status: 403 });

  const { id } = await context.params;
  const targetId = Number(id);
  const db = getDb();
  const [deleted] = await db.delete(categories).where(eq(categories.id, targetId)).returning({ id: categories.id });
  if (!deleted) return NextResponse.json({ message: 'Category not found.' }, { status: 404 });

  return NextResponse.json({ message: 'Category deleted.', id: deleted.id });
}


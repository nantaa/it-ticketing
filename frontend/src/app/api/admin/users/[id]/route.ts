import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

const updateUserSchema = z.object({
  name: z.string().min(2).max(255).optional(),
  email: z.string().email().max(255).optional(),
  password: z.string().min(6).max(128).optional(),
  role: z.enum(['user', 'agent', 'admin']).optional(),
  department_id: z.number().int().positive().nullable().optional(),
  phone: z.string().max(30).nullable().optional(),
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
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return NextResponse.json({ message: 'Invalid user ID.' }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: 'Invalid user data.', errors: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const db = getDb();
  const [existing] = await db.select().from(users).where(eq(users.id, targetId)).limit(1);
  if (!existing) return NextResponse.json({ message: 'User not found.' }, { status: 404 });

  const updates: Partial<typeof users.$inferInsert> = { updatedAt: new Date() };
  if (parsed.data.name !== undefined) updates.name = parsed.data.name.trim();
  if (parsed.data.email !== undefined) updates.email = parsed.data.email.toLowerCase();
  if (parsed.data.role !== undefined) updates.role = parsed.data.role;
  if (parsed.data.department_id !== undefined) updates.departmentId = parsed.data.department_id;
  if (parsed.data.phone !== undefined) updates.phone = parsed.data.phone;
  if (parsed.data.password) updates.passwordHash = await bcrypt.hash(parsed.data.password, 10);

  const [updated] = await db
    .update(users)
    .set(updates)
    .where(eq(users.id, targetId))
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      department_id: users.departmentId,
      created_at: users.createdAt,
      updated_at: users.updatedAt,
    });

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
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return NextResponse.json({ message: 'Invalid user ID.' }, { status: 400 });
  }
  if (targetId === me.id) {
    return NextResponse.json({ message: 'You cannot delete your own account.' }, { status: 422 });
  }

  const db = getDb();
  const [deleted] = await db.delete(users).where(eq(users.id, targetId)).returning({ id: users.id });
  if (!deleted) return NextResponse.json({ message: 'User not found.' }, { status: 404 });

  return NextResponse.json({ message: 'User deleted.', id: deleted.id });
}


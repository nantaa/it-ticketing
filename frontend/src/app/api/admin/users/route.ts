import bcrypt from 'bcryptjs';
import { asc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { departments, users } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

const createUserSchema = z.object({
  name: z.string().min(2).max(255),
  email: z.string().email().max(255),
  password: z.string().min(6).max(128),
  role: z.enum(['user', 'agent', 'admin']).default('user'),
  department_id: z.number().int().positive().nullable().optional(),
  phone: z.string().max(30).nullable().optional(),
});

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });
  if (user.role === 'user') return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });

  const url = new URL(request.url);
  const roleFilter = url.searchParams.get('role');
  const db = getDb();
  const baseQuery = db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      department_id: users.departmentId,
      department_name: departments.name,
      department_default_priority: departments.defaultPriority,
      created_at: users.createdAt,
      updated_at: users.updatedAt,
    })
    .from(users)
    .leftJoin(departments, eq(users.departmentId, departments.id));

  const rows =
    roleFilter === 'user' || roleFilter === 'agent' || roleFilter === 'admin'
      ? await baseQuery.where(eq(users.role, roleFilter)).orderBy(asc(users.name))
      : await baseQuery.orderBy(asc(users.name));

  return NextResponse.json({ data: rows });
}

export async function POST(request: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });
  if (me.role !== 'admin') return NextResponse.json({ message: 'Admin only.' }, { status: 403 });

  const body = await request.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: 'Invalid user data.', errors: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const db = getDb();
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, parsed.data.email.toLowerCase()))
    .limit(1);
  if (existing.length > 0) {
    return NextResponse.json({ message: 'Email already exists.' }, { status: 422 });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const [created] = await db
    .insert(users)
    .values({
      name: parsed.data.name.trim(),
      email: parsed.data.email.toLowerCase(),
      passwordHash,
      role: parsed.data.role,
      departmentId: parsed.data.department_id ?? null,
      phone: parsed.data.phone ?? null,
    })
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      department_id: users.departmentId,
      created_at: users.createdAt,
    });

  return NextResponse.json(created, { status: 201 });
}

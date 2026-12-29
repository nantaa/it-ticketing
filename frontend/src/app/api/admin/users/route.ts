import { asc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { departments, users } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });
  if (user.role === 'user') return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });

  const db = getDb();
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      department_id: users.departmentId,
      department_name: departments.name,
      created_at: users.createdAt,
      updated_at: users.updatedAt,
    })
    .from(users)
    .leftJoin(departments, eq(users.departmentId, departments.id))
    .orderBy(asc(users.name));

  return NextResponse.json({ data: rows });
}

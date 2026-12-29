import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { departments, users } from '@/db/schema';
import { SESSION_COOKIE, signSessionToken } from '@/lib/auth';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: 'Email dan password wajib diisi.' }, { status: 422 });
  }

  const db = getDb();
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      passwordHash: users.passwordHash,
      role: users.role,
      departmentId: users.departmentId,
      departmentName: departments.name,
      departmentDefaultPriority: departments.defaultPriority,
    })
    .from(users)
    .leftJoin(departments, eq(users.departmentId, departments.id))
    .where(eq(users.email, parsed.data.email.toLowerCase()))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json({ message: 'Email atau password salah.' }, { status: 401 });
  }

  const user = rows[0];
  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    return NextResponse.json({ message: 'Email atau password salah.' }, { status: 401 });
  }

  const token = signSessionToken(user.id);
  const response = NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department_id: user.departmentId,
      department_name: user.departmentName,
      department_default_priority: user.departmentDefaultPriority ?? 'medium',
    },
  });

  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 7 * 24 * 3600,
  });

  return response;
}


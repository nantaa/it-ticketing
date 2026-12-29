import crypto from 'crypto';
import { cookies } from 'next/headers';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { departments, users } from '@/db/schema';

export const SESSION_COOKIE = 'delta_session';

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'agent' | 'admin';
  departmentId: number | null;
  departmentName: string | null;
  departmentDefaultPriority: 'low' | 'medium' | 'high' | 'critical';
}

function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('AUTH_SECRET must be set (min 16 characters). See DEPLOY_NEON_VERCEL.md.');
  }
  return secret;
}

export function signSessionToken(userId: number): string {
  const payload = `${userId}.${Date.now() + 7 * 24 * 3_600_000}`;
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): number | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [userIdStr, expStr, sig] = parts;
  const payload = `${userIdStr}.${expStr}`;
  const expected = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  if (Number(expStr) < Date.now()) return null;
  const userId = Number(userIdStr);
  return Number.isInteger(userId) && userId > 0 ? userId : null;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  let userId: number | null;
  try {
    userId = verifySessionToken(token);
  } catch {
    return null;
  }
  if (!userId) return null;

  const db = getDb();
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      departmentId: users.departmentId,
      departmentName: departments.name,
      departmentDefaultPriority: departments.defaultPriority,
    })
    .from(users)
    .leftJoin(departments, eq(users.departmentId, departments.id))
    .where(eq(users.id, userId))
    .limit(1);

  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    ...row,
    departmentDefaultPriority: row.departmentDefaultPriority ?? 'medium',
  };
}


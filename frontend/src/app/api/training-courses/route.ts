import { and, asc, eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { trainingCourses } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });

  const bodyFilter = request.nextUrl.searchParams.get('certification_body');
  const db = getDb();

  const whereClause =
    bodyFilter === 'KEMNAKER' || bodyFilter === 'BNSP'
      ? and(eq(trainingCourses.isActive, true), eq(trainingCourses.certificationBody, bodyFilter))
      : eq(trainingCourses.isActive, true);

  const courses = await db
    .select()
    .from(trainingCourses)
    .where(whereClause)
    .orderBy(asc(trainingCourses.sortOrder), asc(trainingCourses.name));

  return NextResponse.json(courses);
}


import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { recomputeQueueInDb } from '@/lib/queue-db';

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });

  const serviceType = request.nextUrl.searchParams.get('service_type') ?? 'dkv';
  if (serviceType !== 'it' && serviceType !== 'uiux' && serviceType !== 'dkv') {
    return NextResponse.json({ message: 'Invalid service_type (use it, uiux, or dkv).' }, { status: 422 });
  }

  const data = await recomputeQueueInDb(serviceType);
  return NextResponse.json({ service_type: serviceType, data });
}


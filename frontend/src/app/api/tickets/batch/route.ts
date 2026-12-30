import crypto from 'crypto';
import { put } from '@vercel/blob';
import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import {
  briefTemplates,
  ticketAttachments,
  ticketBriefs,
  ticketLogs,
  ticketMessages,
  tickets,
  trainingCourses,
  users,
} from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { notifyStaff, notifyUser } from '@/lib/notifications';
import { derivePriorityFromDepartment } from '@/lib/queue';
import { recomputeQueueInDb } from '@/lib/queue-db';
import { getDefaultAssigneeEmail } from '@/lib/ticket-routing';
import { processTrainingFlyer } from '@/lib/training-flyer';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg']);

interface BatchMonthEntry {
  monthKey: string;
  dates?: string[];
  dates_online?: string[];
  dates_offline?: string[];
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });

  const contentType = request.headers.get('content-type') ?? '';
  let baseAnswers: Record<string, unknown> = {};
  let months: BatchMonthEntry[] = [];
  let clientLogoFile: File | null = null;
  let mainPhotoFile: File | null = null;

  if (contentType.includes('multipart/form-data')) {
    const form = await request.formData();
    const answersStr = form.get('answers');
    const monthsStr = form.get('months');
    try {
      if (typeof answersStr === 'string') baseAnswers = JSON.parse(answersStr);
      if (typeof monthsStr === 'string') months = JSON.parse(monthsStr);
    } catch {
      return NextResponse.json({ message: 'Format JSON answers atau months tidak valid.' }, { status: 422 });
    }
    const logo = form.get('client_logo');
    if (logo instanceof File && logo.size > 0) clientLogoFile = logo;
    const photo = form.get('main_photo');
    if (photo instanceof File && photo.size > 0) mainPhotoFile = photo;
  } else {
    const body = (await request.json().catch(() => ({}))) as {
      answers?: Record<string, unknown>;
      months?: BatchMonthEntry[];
    };
    baseAnswers = body.answers ?? {};
    months = Array.isArray(body.months) ? body.months : [];
  }

  if (months.length === 0) {
    return NextResponse.json(
      { message: 'Pilih minimal 1 bulan jadwal.' },
      { status: 422 }
    );
  }
  if (months.length > 12) {
    return NextResponse.json(
      { message: 'Maksimal 12 bulan dalam satu pengiriman.' },
      { status: 422 }
    );
  }

  for (const [key, file] of [
    ['client_logo', clientLogoFile],
    ['main_photo', mainPhotoFile],
  ] as const) {
    if (!file) continue;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      return NextResponse.json(
        { errors: { [key]: ['File harus berformat PNG atau JPG.'] } },
        { status: 422 }
      );
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { errors: { [key]: ['Ukuran file maksimal 5 MB.'] } },
        { status: 422 }
      );
    }
  }

  const db = getDb();
  const [templateRow] = await db
    .select()
    .from(briefTemplates)
    .where(and(eq(briefTemplates.slug, 'training_special'), eq(briefTemplates.isActive, true)))
    .limit(1);

  if (!templateRow) {
    return NextResponse.json({ message: 'Brief template tidak ditemukan.' }, { status: 404 });
  }

  const courses = await db
    .select({
      name: trainingCourses.name,
      jp: trainingCourses.jp,
      days: trainingCourses.days,
      certificationBody: trainingCourses.certificationBody,
    })
    .from(trainingCourses)
    .where(eq(trainingCourses.isActive, true));

  // Validate EVERY month before inserting any ticket
  const processedMonths = [];
  for (const entry of months) {
    const mergedAnswers: Record<string, unknown> = {
      ...baseAnswers,
      dates: entry.dates ?? [],
      dates_online: entry.dates_online ?? [],
      dates_offline: entry.dates_offline ?? [],
    };
    const result = processTrainingFlyer(
      mergedAnswers,
      { name: user.name, email: user.email },
      courses,
      { hasClientLogoFile: Boolean(clientLogoFile) }
    );
    if (!result.ok) {
      return NextResponse.json(
        {
          message: `Validasi jadwal bulan ${entry.monthKey} gagal.`,
          monthKey: entry.monthKey,
          errors: result.errors,
        },
        { status: 422 }
      );
    }
    processedMonths.push({ monthKey: entry.monthKey, result });
  }

  // Check Blob config BEFORE inserting any ticket
  if ((clientLogoFile || mainPhotoFile) && !process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { message: 'Penyimpanan file belum dikonfigurasi (BLOB_READ_WRITE_TOKEN).' },
      { status: 503 }
    );
  }

  // Upload shared images once to Vercel Blob
  const uploadedFiles: Array<{ fieldKey: string; name: string; url: string; type: string; size: number }> = [];
  const batchId = crypto.randomUUID();

  for (const [fieldKey, file] of [
    ['client_logo', clientLogoFile],
    ['main_photo', mainPhotoFile],
  ] as const) {
    if (!file) continue;
    const blob = await put(`batches/${batchId}/${fieldKey}-${file.name}`, file, {
      access: 'public',
    });
    uploadedFiles.push({
      fieldKey,
      name: file.name,
      url: blob.url,
      type: file.type,
      size: file.size,
    });
  }

  const priority = derivePriorityFromDepartment(
    user.departmentName,
    user.departmentDefaultPriority
  );

  const createdIds: number[] = [];
  const allWarnings: string[] = [];
  const [defaultAssignee] = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(eq(users.email, getDefaultAssigneeEmail('dkv')))
    .limit(1);

  for (let i = 0; i < processedMonths.length; i += 1) {
    const { monthKey, result } = processedMonths[i];
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const ticketNumber = `DLT-${Date.now().toString().slice(-6)}-${i + 1}${suffix.slice(0, 3)}`;

    const [created] = await db
      .insert(tickets)
      .values({
        ticketNumber,
        title: result.title,
        description: result.summaryText,
        serviceType: 'dkv',
        priority,
        status: 'open',
        requestedDueDate: result.dueDate,
        briefTemplateId: templateRow.id,
        briefVersion: templateRow.version,
        batchId,
        scheduleMonth: monthKey,
        source: 'web',
        userId: user.id,
        assignedAgentId: defaultAssignee?.id ?? null,
        departmentId: user.departmentId,
      })
      .returning();

    createdIds.push(created.id);
    if (result.warnings.length > 0) {
      allWarnings.push(...result.warnings.map((w) => `[${monthKey}] ${w}`));
    }

    await db.insert(ticketLogs).values({
      ticketId: created.id,
      actorId: user.id,
      action: 'created',
      toValue: 'open',
      note: `Batch ${batchId} (${monthKey}), priority auto-set to ${priority}`,
    });

    await db.insert(ticketMessages).values({
      ticketId: created.id,
      senderId: user.id,
      senderType: 'user',
      body: result.summaryText,
      isInternal: false,
      source: 'web',
    });

    await db.insert(ticketBriefs).values({
      ticketId: created.id,
      briefTemplateId: templateRow.id,
      templateVersion: templateRow.version,
      answersJson: result.answersJson as unknown as Record<string, unknown>,
      summaryText: result.summaryText,
    });

    for (const file of uploadedFiles) {
      await db.insert(ticketAttachments).values({
        ticketId: created.id,
        uploadedBy: user.id,
        fieldKey: file.fieldKey,
        originalName: file.name,
        blobUrl: file.url,
        mimeType: file.type,
        sizeBytes: file.size,
      });
    }
  }

  const queueItems = await recomputeQueueInDb('dkv');
  const createdTickets = queueItems.filter((item) => createdIds.includes(item.id));

  if (defaultAssignee && defaultAssignee.id !== user.id) {
    await notifyUser({
      userId: defaultAssignee.id,
      ticketId: createdIds[0] ?? null,
      title: `Batch flyer (${createdTickets.length} bulan)`,
      body: `${user.name} mengirim ${createdTickets.length} tiket jadwal pelatihan untuk Anda.`,
      type: 'assigned',
    });
  } else {
    await notifyStaff(
      {
        ticketId: createdIds[0] ?? null,
        title: `Batch flyer (${createdTickets.length} bulan)`,
        body: `${user.name} mengirim ${createdTickets.length} tiket jadwal pelatihan.`,
        type: 'ticket_created',
      },
      user.id
    );
  }

  return NextResponse.json(
    {
      batch_id: batchId,
      count: createdTickets.length,
      tickets: createdTickets,
      ...(allWarnings.length > 0 ? { warnings: allWarnings } : {}),
    },
    { status: 201 }
  );
}


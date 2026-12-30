import crypto from 'crypto';
import { put } from '@vercel/blob';
import { and, count, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import {
  briefTemplates,
  categories,
  ticketAttachments,
  ticketBriefs,
  ticketLogs,
  ticketMessages,
  tickets,
  trainingCourses,
  users,
} from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { buildBriefSummary, validateBriefSchema, type BriefSchema } from '@/lib/brief-validator';
import { notifyStaff, notifyUser } from '@/lib/notifications';
import { derivePriorityFromDepartment, type ServiceTrack } from '@/lib/queue';
import { recomputeQueueInDb } from '@/lib/queue-db';
import { getDefaultAssigneeEmail } from '@/lib/ticket-routing';
import { parseTicketListParams, serializeTicket } from '@/lib/ticket-serializer';
import { processTrainingFlyer } from '@/lib/training-flyer';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg']);

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });

  const params = parseTicketListParams(request.nextUrl.searchParams);
  const db = getDb();

  const conditions = [];
  if (user.role === 'user') {
    conditions.push(eq(tickets.userId, user.id));
  } else if (params.scope === 'assigned') {
    conditions.push(eq(tickets.assignedAgentId, user.id));
  } else if (params.scope === 'mine') {
    conditions.push(eq(tickets.userId, user.id));
  }
  if (params.serviceType) conditions.push(eq(tickets.serviceType, params.serviceType));
  if (params.status) conditions.push(eq(tickets.status, params.status));
  if (params.priority) conditions.push(eq(tickets.priority, params.priority));
  if (params.search) {
    const pattern = `%${params.search}%`;
    conditions.push(or(ilike(tickets.title, pattern), ilike(tickets.ticketNumber, pattern)));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const [{ total }] = await db
    .select({ total: count() })
    .from(tickets)
    .where(whereClause);

  const offset = (params.page - 1) * params.perPage;
  const rows = await db
    .select({
      ticket: tickets,
      categoryName: categories.name,
      agentName: users.name,
    })
    .from(tickets)
    .leftJoin(categories, eq(tickets.categoryId, categories.id))
    .leftJoin(users, eq(tickets.assignedAgentId, users.id))
    .where(whereClause)
    .orderBy(desc(tickets.createdAt))
    .limit(params.perPage)
    .offset(offset);

  const ticketIds = rows.map((r) => r.ticket.id);
  const msgCountMap = new Map<number, number>();
  if (ticketIds.length > 0) {
    const msgCounts = await db
      .select({
        ticketId: ticketMessages.ticketId,
        cnt: sql<number>`count(*)::int`,
      })
      .from(ticketMessages)
      .where(
        user.role === 'user'
          ? and(inArray(ticketMessages.ticketId, ticketIds), eq(ticketMessages.isInternal, false))
          : inArray(ticketMessages.ticketId, ticketIds)
      )
      .groupBy(ticketMessages.ticketId);
    for (const mc of msgCounts) {
      msgCountMap.set(mc.ticketId, Number(mc.cnt));
    }
  }

  const serialized = rows.map((r) =>
    serializeTicket({
      ...r.ticket,
      category: r.ticket.categoryId && r.categoryName ? { id: r.ticket.categoryId, name: r.categoryName } : null,
      assignedAgent: r.ticket.assignedAgentId && r.agentName ? { id: r.ticket.assignedAgentId, name: r.agentName } : null,
      messagesCount: msgCountMap.get(r.ticket.id) ?? 0,
    })
  );

  const totalNum = Number(total);
  const lastPage = Math.max(1, Math.ceil(totalNum / params.perPage));

  return NextResponse.json({
    data: serialized,
    current_page: params.page,
    last_page: lastPage,
    per_page: params.perPage,
    total: totalNum,
    from: totalNum > 0 ? offset + 1 : 0,
    to: totalNum > 0 ? offset + serialized.length : 0,
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });

  const contentType = request.headers.get('content-type') ?? '';
  let serviceTypeRaw = 'it';
  let briefSlug: string | null = null;
  let variant: string | null = null;
  let titleInput = '';
  let descriptionInput = '';
  let categoryId: number | null = null;
  let rawAnswers: Record<string, unknown> = {};
  let clientLogoFile: File | null = null;
  let mainPhotoFile: File | null = null;

  if (contentType.includes('multipart/form-data')) {
    const form = await request.formData();
    serviceTypeRaw = String(form.get('service_type') ?? 'it');
    briefSlug = form.get('brief_template_slug') ? String(form.get('brief_template_slug')) : null;
    variant = form.get('variant') ? String(form.get('variant')) : null;
    titleInput = String(form.get('title') ?? '');
    descriptionInput = String(form.get('description') ?? '');
    categoryId = form.get('category_id') ? Number(form.get('category_id')) : null;
    const answersStr = form.get('answers');
    if (typeof answersStr === 'string') {
      try {
        rawAnswers = JSON.parse(answersStr) as Record<string, unknown>;
      } catch {
        return NextResponse.json({ message: 'Format JSON answers tidak valid.' }, { status: 422 });
      }
    }
    const logo = form.get('client_logo');
    if (logo instanceof File && logo.size > 0) clientLogoFile = logo;
    const photo = form.get('main_photo');
    if (photo instanceof File && photo.size > 0) mainPhotoFile = photo;
  } else {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    serviceTypeRaw = String(body.service_type ?? 'it');
    briefSlug = typeof body.brief_template_slug === 'string' ? body.brief_template_slug : null;
    variant = typeof body.variant === 'string' ? body.variant : null;
    titleInput = typeof body.title === 'string' ? body.title : '';
    descriptionInput = typeof body.description === 'string' ? body.description : '';
    categoryId = body.category_id ? Number(body.category_id) : null;
    rawAnswers =
      body.answers && typeof body.answers === 'object'
        ? (body.answers as Record<string, unknown>)
        : {};
  }

  // Validate image uploads (PNG/JPG, max 5 MB each)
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

  if (serviceTypeRaw !== 'it' && serviceTypeRaw !== 'uiux' && serviceTypeRaw !== 'dkv') {
    return NextResponse.json(
      { errors: { service_type: ['Pilih departemen tujuan: it, uiux, atau dkv.'] } },
      { status: 422 }
    );
  }
  const serviceType = serviceTypeRaw as ServiceTrack;

  // Priority is ALWAYS derived from requester's department (Management = critical)
  const priority = derivePriorityFromDepartment(
    user.departmentName,
    user.departmentDefaultPriority
  );

  const db = getDb();
  let finalTitle = titleInput;
  let finalDescription = descriptionInput;
  let requestedDueDate: string | null = null;
  let warnings: string[] = [];
  let templateRow: typeof briefTemplates.$inferSelect | null = null;
  let briefAnswersJson: Record<string, unknown> | null = null;
  let briefSummary: string | null = null;

  if (briefSlug) {
    const found = await db
      .select()
      .from(briefTemplates)
      .where(and(eq(briefTemplates.slug, briefSlug), eq(briefTemplates.isActive, true)))
      .limit(1);
    if (found.length === 0) {
      return NextResponse.json({ message: 'Brief template tidak ditemukan.' }, { status: 404 });
    }
    templateRow = found[0];

    if (templateRow.slug === 'training_special') {
      const courses = await db
        .select({
          name: trainingCourses.name,
          jp: trainingCourses.jp,
          days: trainingCourses.days,
          certificationBody: trainingCourses.certificationBody,
        })
        .from(trainingCourses)
        .where(eq(trainingCourses.isActive, true));

      const result = processTrainingFlyer(
        rawAnswers,
        { name: user.name, email: user.email },
        courses,
        { hasClientLogoFile: Boolean(clientLogoFile) }
      );
      if (!result.ok) {
        return NextResponse.json({ message: 'Validasi brief gagal.', errors: result.errors }, { status: 422 });
      }
      finalTitle = result.title;
      finalDescription = result.summaryText;
      requestedDueDate = result.dueDate;
      warnings = result.warnings;
      briefAnswersJson = result.answersJson as unknown as Record<string, unknown>;
      briefSummary = result.summaryText;
    } else {
      const validated = validateBriefSchema(
        templateRow.schemaJson as BriefSchema,
        rawAnswers,
        variant
      );
      if (!validated.ok) {
        return NextResponse.json({ message: 'Validasi brief gagal.', errors: validated.errors }, { status: 422 });
      }
      briefSummary = buildBriefSummary(templateRow.name, validated.answers, variant);
      finalTitle = titleInput || `Brief: ${templateRow.name}`;
      finalDescription = descriptionInput || briefSummary;
      briefAnswersJson = validated.answers;
    }
  } else {
    if (!finalTitle.trim() || !finalDescription.trim()) {
      return NextResponse.json(
        { message: 'Judul dan deskripsi wajib diisi.' },
        { status: 422 }
      );
    }
  }

  const hasUploads = Boolean(clientLogoFile || mainPhotoFile);
  if (hasUploads && !process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { message: 'Penyimpanan file belum dikonfigurasi (BLOB_READ_WRITE_TOKEN).' },
      { status: 503 }
    );
  }

  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const ticketNumber = `DLT-${Date.now().toString().slice(-6)}-${suffix}`;

  // Auto-assign to default representative ("Penanggung Jawab") for this track
  const defaultEmail = getDefaultAssigneeEmail(serviceType);
  const [defaultAssignee] = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(eq(users.email, defaultEmail))
    .limit(1);

  const [created] = await db
    .insert(tickets)
    .values({
      ticketNumber,
      title: finalTitle,
      description: finalDescription,
      categoryId,
      serviceType,
      priority,
      status: 'open',
      requestedDueDate,
      briefTemplateId: templateRow?.id ?? null,
      briefVersion: templateRow?.version ?? null,
      source: 'web',
      userId: user.id,
      assignedAgentId: defaultAssignee?.id ?? null,
      departmentId: user.departmentId,
    })
    .returning();

  await db.insert(ticketLogs).values({
    ticketId: created.id,
    actorId: user.id,
    action: 'created',
    toValue: 'open',
    note: `Prioritas otomatis: ${priority}. Penanggung Jawab: ${defaultAssignee?.name ?? 'Belum ditugaskan'}`,
  });

  await db.insert(ticketMessages).values({
    ticketId: created.id,
    senderId: user.id,
    senderType: 'user',
    body: finalDescription,
    isInternal: false,
    source: 'web',
  });

  if (templateRow && briefAnswersJson) {
    await db.insert(ticketBriefs).values({
      ticketId: created.id,
      briefTemplateId: templateRow.id,
      templateVersion: templateRow.version,
      variant,
      answersJson: briefAnswersJson,
      summaryText: briefSummary,
    });
  }

  // Upload files to Vercel Blob when configured
  for (const [fieldKey, file] of [
    ['client_logo', clientLogoFile],
    ['main_photo', mainPhotoFile],
  ] as const) {
    if (!file) continue;
    const blob = await put(`tickets/${created.id}/${fieldKey}-${file.name}`, file, {
      access: 'public',
    });
    await db.insert(ticketAttachments).values({
      ticketId: created.id,
      uploadedBy: user.id,
      fieldKey,
      originalName: file.name,
      blobUrl: blob.url,
      mimeType: file.type,
      sizeBytes: file.size,
    });
  }

  await recomputeQueueInDb(serviceType);
  const [fresh] = await db.select().from(tickets).where(eq(tickets.id, created.id)).limit(1);

  if (defaultAssignee && defaultAssignee.id !== user.id) {
    await notifyUser({
      userId: defaultAssignee.id,
      ticketId: fresh.id,
      title: `Tiket baru ditugaskan: ${fresh.ticketNumber}`,
      body: `${user.name} mengajukan: ${fresh.title}`,
      type: 'assigned',
    });
  } else {
    await notifyStaff(
      {
        ticketId: fresh.id,
        title: `Tiket baru ${fresh.ticketNumber}`,
        body: `${user.name} mengajukan: ${fresh.title}`,
        type: 'ticket_created',
      },
      user.id
    );
  }

  return NextResponse.json(
    {
      ...serializeTicket(fresh),
      ...(warnings.length > 0 ? { warnings } : {}),
    },
    { status: 201 }
  );
}


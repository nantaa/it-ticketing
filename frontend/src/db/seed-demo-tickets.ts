import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { getDb } from './index';
import {
  briefTemplates,
  categories,
  departments,
  notifications,
  ticketBriefs,
  ticketLogs,
  ticketMessages,
  tickets,
  users,
} from './schema';
import { recomputeQueueInDb } from '../lib/queue-db';

async function main() {
  const db = getDb();

  // Check if sample tickets already exist (idempotent)
  const existing = await db.select({ id: tickets.id }).from(tickets).limit(1);
  if (existing.length > 0) {
    console.log('Tickets table already has data. Skipping seed.');
    return;
  }

  const allDepts = await db.select().from(departments);
  const deptByName = new Map(allDepts.map((d) => [d.name, d]));

  const allCats = await db.select().from(categories);
  const catByService = new Map<string, number>();
  for (const c of allCats) {
    if (!catByService.has(c.serviceType)) catByService.set(c.serviceType, c.id);
  }

  const [adminUser] = await db.select().from(users).where(eq(users.role, 'admin')).limit(1);
  if (!adminUser) {
    console.error('No admin user found in DB. Create admin first.');
    process.exit(1);
  }

  // Ensure 2 sample requester/agent accounts exist (non-destructive if already present)
  const ensureUser = async (
    name: string,
    email: string,
    role: 'user' | 'agent',
    deptName: string
  ) => {
    const [found] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (found) return found;
    const hash = await bcrypt.hash('DeltaDemo2026!', 10);
    const deptId = deptByName.get(deptName)?.id ?? null;
    const [created] = await db
      .insert(users)
      .values({ name, email, passwordHash: hash, role, departmentId: deptId })
      .returning();
    return created;
  };

  const agentRina = await ensureUser('Rina Pratama', 'rina.agent@delta.co.id', 'agent', 'IT & Digital');
  const userMarketing = await ensureUser('Intan Sari', 'intan.marketing@delta.co.id', 'user', 'Marketing');
  const userOps = await ensureUser('Budi Santoso', 'budi.ops@delta.co.id', 'user', 'Operasional');
  const userMgmt = await ensureUser('Aryo Wibowo', 'aryo.mgmt@delta.co.id', 'user', 'Management');

  const [flyerTemplate] = await db
    .select()
    .from(briefTemplates)
    .where(eq(briefTemplates.slug, 'training_special'))
    .limit(1);

  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3_600_000);

  const samples = [
    {
      ticketNumber: 'DLT-270101-A1',
      title: 'Flyer Ahli K3 Umum (KEMNAKER) — Januari 2027',
      description: 'Brief flyer publik Ahli K3 Umum 120 JP (12 hari), metode Blended, Bekasi TC Delta. Jadwal online 11-16 Jan, offline 18-23 Jan (Minggu dilewati).',
      serviceType: 'dkv' as const,
      priority: 'critical' as const,
      status: 'in_progress' as const,
      userId: userMgmt.id,
      departmentId: userMgmt.departmentId,
      assignedAgentId: agentRina.id,
      categoryId: catByService.get('dkv') ?? null,
      briefTemplateId: flyerTemplate?.id ?? null,
      briefVersion: flyerTemplate?.version ?? null,
      requestedDueDate: '2027-01-05',
      scheduleMonth: '2027-01',
      createdAt: hoursAgo(30),
      startedAt: hoursAgo(20),
      resolvedAt: null,
    },
    {
      ticketNumber: 'DLT-270102-B2',
      title: 'Flyer Operator Forklift Kelas 2 — Batch Q1',
      description: 'Brief flyer pelatihan khusus klien PT Nusantara Logistik. Metode Classical 4 hari, wajib logo klien.',
      serviceType: 'dkv' as const,
      priority: 'high' as const,
      status: 'queued' as const,
      userId: userOps.id,
      departmentId: userOps.departmentId,
      assignedAgentId: null,
      categoryId: catByService.get('dkv') ?? null,
      briefTemplateId: flyerTemplate?.id ?? null,
      briefVersion: flyerTemplate?.version ?? null,
      requestedDueDate: '2027-01-10',
      scheduleMonth: '2027-01',
      createdAt: hoursAgo(12),
      startedAt: null,
      resolvedAt: null,
    },
    {
      ticketNumber: 'DLT-270103-C3',
      title: 'Custom Zoom Background Webinar K3 Nasional',
      description: 'Ukuran standar 16:9, tampilkan logo Delta Group, judul webinar, dan tanggal acara 20 Januari 2027.',
      serviceType: 'dkv' as const,
      priority: 'medium' as const,
      status: 'open' as const,
      userId: userMarketing.id,
      departmentId: userMarketing.departmentId,
      assignedAgentId: null,
      categoryId: catByService.get('dkv') ?? null,
      briefTemplateId: null,
      briefVersion: null,
      requestedDueDate: '2027-01-12',
      scheduleMonth: null,
      createdAt: hoursAgo(5),
      startedAt: null,
      resolvedAt: null,
    },
    {
      ticketNumber: 'DLT-270104-D4',
      title: 'Audit UX Halaman Pendaftaran Public Training',
      description: 'Pengguna mengeluhkan form terlalu panjang di layar ponsel. Mohon wireframe revisi 2 langkah.',
      serviceType: 'uiux' as const,
      priority: 'high' as const,
      status: 'in_progress' as const,
      userId: userOps.id,
      departmentId: userOps.departmentId,
      assignedAgentId: agentRina.id,
      categoryId: catByService.get('uiux') ?? null,
      briefTemplateId: null,
      briefVersion: null,
      requestedDueDate: '2027-01-08',
      scheduleMonth: null,
      createdAt: hoursAgo(18),
      startedAt: hoursAgo(10),
      resolvedAt: null,
    },
    {
      ticketNumber: 'DLT-270105-E5',
      title: 'Prototype Dashboard Laporan Peserta',
      description: 'Perlu mockup interaktif ringkasan peserta lulus & sertifikat terbit per bulan.',
      serviceType: 'uiux' as const,
      priority: 'medium' as const,
      status: 'in_review' as const,
      userId: userMarketing.id,
      departmentId: userMarketing.departmentId,
      assignedAgentId: agentRina.id,
      categoryId: catByService.get('uiux') ?? null,
      briefTemplateId: null,
      briefVersion: null,
      requestedDueDate: '2027-01-07',
      scheduleMonth: null,
      createdAt: hoursAgo(26),
      startedAt: hoursAgo(16),
      resolvedAt: null,
    },
    {
      ticketNumber: 'DLT-270106-F6',
      title: 'Akses VPN Kantor Pusat Bermasalah',
      description: 'Koneksi VPN selalu putus setiap 5 menit dari jaringan ISP kantor cabang.',
      serviceType: 'it' as const,
      priority: 'critical' as const,
      status: 'open' as const,
      userId: userMgmt.id,
      departmentId: userMgmt.departmentId,
      assignedAgentId: null,
      categoryId: catByService.get('it') ?? null,
      briefTemplateId: null,
      briefVersion: null,
      requestedDueDate: null,
      scheduleMonth: null,
      createdAt: hoursAgo(10), // triggers SLA breach if critical SLA is <= 4h
      startedAt: null,
      resolvedAt: null,
    },
    {
      ticketNumber: 'DLT-270107-G7',
      title: 'Setup Akun Email & Google Workspace Karyawan Baru',
      description: 'Mohon buatkan email untuk 2 staf baru divisi Marketing mulai aktif Senin depan.',
      serviceType: 'it' as const,
      priority: 'medium' as const,
      status: 'resolved' as const,
      userId: userMarketing.id,
      departmentId: userMarketing.departmentId,
      assignedAgentId: agentRina.id,
      categoryId: catByService.get('it') ?? null,
      briefTemplateId: null,
      briefVersion: null,
      requestedDueDate: null,
      scheduleMonth: null,
      createdAt: hoursAgo(14),
      startedAt: hoursAgo(12),
      resolvedAt: hoursAgo(1),
    },
    {
      ticketNumber: 'DLT-270108-H8',
      title: 'Ganti Toner Printer Ruang Operasional Lantai 2',
      description: 'Hasil cetak sudah pudar pada dokumen surat tugas pelatihan.',
      serviceType: 'it' as const,
      priority: 'low' as const,
      status: 'resolved' as const,
      userId: userOps.id,
      departmentId: userOps.departmentId,
      assignedAgentId: agentRina.id,
      categoryId: catByService.get('it') ?? null,
      briefTemplateId: null,
      briefVersion: null,
      requestedDueDate: null,
      scheduleMonth: null,
      createdAt: hoursAgo(36),
      startedAt: hoursAgo(32),
      resolvedAt: hoursAgo(2),
    },
  ];

  const inserted = [];
  for (const s of samples) {
    const [row] = await db
      .insert(tickets)
      .values({
        ...s,
        source: 'web',
        updatedAt: s.resolvedAt ?? s.startedAt ?? s.createdAt,
      })
      .returning();
    inserted.push(row);

    await db.insert(ticketLogs).values({
      ticketId: row.id,
      actorId: s.userId,
      action: 'created',
      toValue: 'open',
      note: `Tiket contoh dibuat dengan prioritas ${s.priority}`,
    });

    await db.insert(ticketMessages).values({
      ticketId: row.id,
      senderId: s.userId,
      senderType: 'user',
      body: s.description,
      isInternal: false,
      source: 'web',
    });

    if (s.status === 'in_progress' || s.status === 'in_review') {
      await db.insert(ticketMessages).values({
        ticketId: row.id,
        senderId: agentRina.id,
        senderType: 'agent',
        body: 'Permintaan sudah diterima dan sedang kami kerjakan. Estimasi draft pertama akan kami kirimkan segera.',
        isInternal: false,
        source: 'web',
      });
    }

    if (s.briefTemplateId && flyerTemplate) {
      await db.insert(ticketBriefs).values({
        ticketId: row.id,
        briefTemplateId: s.briefTemplateId,
        templateVersion: flyerTemplate.version,
        answersJson: {
          training_name: s.title,
          method: s.ticketNumber.includes('A1') ? 'Blended' : 'Classical',
          location: 'Bekasi, TC Delta',
          dates_online: s.ticketNumber.includes('A1')
            ? ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-16']
            : [],
          dates_offline: s.ticketNumber.includes('A1')
            ? ['2027-01-18', '2027-01-19', '2027-01-20', '2027-01-21', '2027-01-22', '2027-01-23']
            : [],
        },
        summaryText: s.description,
      });
    }
  }

  // Recompute live queues for all 3 tracks
  await recomputeQueueInDb('it');
  await recomputeQueueInDb('uiux');
  await recomputeQueueInDb('dkv');

  // Seed sample reminders/notifications for admin & demo users
  await db.insert(notifications).values([
    {
      userId: adminUser.id,
      ticketId: inserted[5].id,
      title: `Pengingat SLA: ${inserted[5].ticketNumber}`,
      body: 'Tiket prioritas utama "Akses VPN Kantor Pusat Bermasalah" melewati batas SLA dan perlu ditugaskan segera.',
      type: 'priority_override',
      isRead: false,
    },
    {
      userId: adminUser.id,
      ticketId: inserted[0].id,
      title: `Tiket aktif DKV: ${inserted[0].ticketNumber}`,
      body: 'Aryo Wibowo menunggu update draft pertama Flyer Ahli K3 Umum.',
      type: 'ticket_created',
      isRead: false,
    },
    {
      userId: adminUser.id,
      ticketId: inserted[4].id,
      title: `Menunggu review: ${inserted[4].ticketNumber}`,
      body: 'Prototype Dashboard Laporan Peserta siap ditinjau.',
      type: 'status_changed',
      isRead: false,
    },
    {
      userId: userMarketing.id,
      ticketId: inserted[6].id,
      title: `Tiket selesai: ${inserted[6].ticketNumber}`,
      body: 'Akun email & Google Workspace karyawan baru sudah aktif.',
      type: 'status_changed',
      isRead: false,
    },
    {
      userId: userOps.id,
      ticketId: inserted[3].id,
      title: `Balasan tim di ${inserted[3].ticketNumber}`,
      body: 'Rina Pratama: Permintaan audit UX sedang dikerjakan.',
      type: 'reply',
      isRead: false,
    },
  ]);

  console.log(`Seeded ${inserted.length} sample tickets, queues recomputed, and 5 notifications created.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

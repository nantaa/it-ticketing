import bcrypt from 'bcryptjs';
import { eq, ne } from 'drizzle-orm';
import { getDb } from './index';
import {
  briefTemplates,
  categories,
  departments,
  notifications,
  ticketAttachments,
  ticketBriefs,
  ticketLogs,
  ticketMessages,
  tickets,
  users,
} from './schema';
import { recomputeQueueInDb } from '../lib/queue-db';

interface SeedPerson {
  name: string;
  email: string;
  role: 'user' | 'agent';
  department: string;
}

const DEFAULT_SEED_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || 'Delta2027!';

const REAL_USERS: SeedPerson[] = [
  // Marketing (8)
  { name: 'Intang', email: 'intang@gmail.com', role: 'user', department: 'Marketing' },
  { name: 'Yoppi', email: 'yoppi@gmail.com', role: 'user', department: 'Marketing' },
  { name: 'Anik', email: 'anik@gmail.com', role: 'user', department: 'Marketing' },
  { name: 'Atikah', email: 'atikah@gmail.com', role: 'user', department: 'Marketing' },
  { name: 'Bayu', email: 'bayu@gmail.com', role: 'user', department: 'Marketing' },
  { name: 'Tya', email: 'tya@gmail.com', role: 'user', department: 'Marketing' },
  { name: 'Alim Medan', email: 'alim.medan@gmail.com', role: 'user', department: 'Marketing' },
  { name: 'Afidah', email: 'afidah@gmail.com', role: 'user', department: 'Marketing' },

  // DNP (11)
  { name: 'Dheas', email: 'dheas@gmail.com', role: 'user', department: 'DNP' },
  { name: 'Arda', email: 'arda@gmail.com', role: 'user', department: 'DNP' },
  { name: 'Selvi', email: 'selvi@gmail.com', role: 'user', department: 'DNP' },
  { name: 'Deni', email: 'deni@gmail.com', role: 'user', department: 'DNP' },
  { name: 'Adi Octa', email: 'adi.octa@gmail.com', role: 'user', department: 'DNP' },
  { name: 'Dylan', email: 'dylan@gmail.com', role: 'user', department: 'DNP' },
  { name: 'Reza', email: 'reza@gmail.com', role: 'user', department: 'DNP' },
  { name: 'Rendi', email: 'rendi@gmail.com', role: 'user', department: 'DNP' },
  { name: 'Ondo', email: 'ondo@gmail.com', role: 'user', department: 'DNP' },
  { name: 'Celline', email: 'celline@gmail.com', role: 'user', department: 'DNP' },
  { name: 'Pipit', email: 'pipit@gmail.com', role: 'user', department: 'DNP' },

  // Finance (4)
  { name: 'Rina', email: 'rina@gmail.com', role: 'user', department: 'Finance' },
  { name: 'Rara', email: 'rara@gmail.com', role: 'user', department: 'Finance' },
  { name: 'Indah', email: 'indah.finance@gmail.com', role: 'user', department: 'Finance' },
  { name: 'Salwa', email: 'salwa@gmail.com', role: 'user', department: 'Finance' },

  // BSI (1)
  { name: 'Ria', email: 'ria@gmail.com', role: 'user', department: 'BSI' },

  // PIC (8)
  { name: 'Arinda', email: 'arinda@gmail.com', role: 'user', department: 'PIC' },
  { name: 'Ecashita', email: 'ecashita@gmail.com', role: 'user', department: 'PIC' },
  { name: 'Ghaida', email: 'ghaida@gmail.com', role: 'user', department: 'PIC' },
  { name: 'Farhan', email: 'farhan@gmail.com', role: 'user', department: 'PIC' },
  { name: 'Yuyun', email: 'yuyun@gmail.com', role: 'user', department: 'PIC' },
  { name: 'Rofi', email: 'rofi@gmail.com', role: 'user', department: 'PIC' },
  { name: 'Daniel', email: 'daniel@gmail.com', role: 'user', department: 'PIC' },
  { name: 'Hafid', email: 'hafid@gmail.com', role: 'user', department: 'PIC' },

  // Operasional (4)
  { name: 'Ata', email: 'ata@gmail.com', role: 'user', department: 'Operasional' },
  { name: 'Indah', email: 'indah.operasional@gmail.com', role: 'user', department: 'Operasional' },
  { name: 'Fadlan', email: 'fadlan@gmail.com', role: 'user', department: 'Operasional' },
  { name: 'Rusdi Paul', email: 'rusdi.paul@gmail.com', role: 'user', department: 'Operasional' },

  // Management (7 — highest priority: critical)
  { name: 'Sri Enggarwati', email: 'sri.enggarwati@gmail.com', role: 'user', department: 'Management' },
  { name: 'Deka Perdanawan Rudianto', email: 'deka.perdanawan@gmail.com', role: 'user', department: 'Management' },
  { name: 'Terzha Rudianto Perdanawan', email: 'terzha.rudianto@gmail.com', role: 'user', department: 'Management' },
  { name: 'Ova', email: 'ova@gmail.com', role: 'user', department: 'Management' },
  { name: 'Pranan Jaya Barus', email: 'pranan.jaya@gmail.com', role: 'user', department: 'Management' },
  { name: 'Sri Purnomo', email: 'sri.purnomo@gmail.com', role: 'user', department: 'Management' },
  { name: 'Supriadi', email: 'supriadi@gmail.com', role: 'user', department: 'Management' },

  // Agents (3 unique: IT = Kevin & Aryo, UI/UX = Kevin, DKV = Didit)
  { name: 'Kevin', email: 'kevin@gmail.com', role: 'agent', department: 'IT & Digital' },
  { name: 'Aryo', email: 'aryo@gmail.com', role: 'agent', department: 'IT & Digital' },
  { name: 'Didit', email: 'didit@gmail.com', role: 'agent', department: 'IT & Digital' },
];

async function main() {
  const db = getDb();

  // 1. Clean all ticket-related data & notifications
  await db.delete(notifications);
  await db.delete(ticketAttachments);
  await db.delete(ticketBriefs);
  await db.delete(ticketLogs);
  await db.delete(ticketMessages);
  await db.delete(tickets);

  // 2. Delete all non-admin users (keep admin@delta.co.id so /admin remains accessible)
  await db.delete(users).where(ne(users.role, 'admin'));

  // 3. Remove HR & GA department
  await db.delete(departments).where(eq(departments.name, 'HR & GA'));

  // 4. Read canonical departments
  const allDepts = await db.select().from(departments);
  const deptByName = new Map(allDepts.map((d) => [d.name, d.id]));

  // 5. Insert all 46 real users
  const passwordHash = await bcrypt.hash(DEFAULT_SEED_PASSWORD, 10);
  const userByEmail = new Map<string, typeof users.$inferSelect>();

  for (const person of REAL_USERS) {
    const departmentId = deptByName.get(person.department) ?? null;
    const [created] = await db
      .insert(users)
      .values({
        name: person.name,
        email: person.email,
        passwordHash,
        role: person.role,
        departmentId,
      })
      .returning();
    userByEmail.set(created.email, created);
  }

  const [adminUser] = await db.select().from(users).where(eq(users.role, 'admin')).limit(1);

  // 6. Populate sample tickets using the new real users
  const allCats = await db.select().from(categories);
  const catByService = new Map<string, number>();
  for (const c of allCats) {
    if (!catByService.has(c.serviceType)) catByService.set(c.serviceType, c.id);
  }

  const [flyerTemplate] = await db
    .select()
    .from(briefTemplates)
    .where(eq(briefTemplates.slug, 'training_special'))
    .limit(1);

  const sri = userByEmail.get('sri.enggarwati@gmail.com')!;
  const intang = userByEmail.get('intang@gmail.com')!;
  const ata = userByEmail.get('ata@gmail.com')!;
  const dheas = userByEmail.get('dheas@gmail.com')!;
  const arinda = userByEmail.get('arinda@gmail.com')!;
  const rinaFin = userByEmail.get('rina@gmail.com')!;
  const kevin = userByEmail.get('kevin@gmail.com')!;
  const aryo = userByEmail.get('aryo@gmail.com')!;
  const didit = userByEmail.get('didit@gmail.com')!;

  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3_600_000);

  const sampleTickets = [
    {
      ticketNumber: 'DLT-270201-M1',
      title: 'Flyer Ahli K3 Umum — Manajemen Januari 2027',
      description: 'Permintaan flyer publik Ahli K3 Umum (120 JP, 12 hari, Blended). Jadwal otomatis melewati hari Minggu.',
      serviceType: 'dkv' as const,
      priority: 'critical' as const,
      status: 'in_progress' as const,
      userId: sri.id,
      departmentId: sri.departmentId,
      assignedAgentId: didit.id,
      categoryId: catByService.get('dkv') ?? null,
      briefTemplateId: flyerTemplate?.id ?? null,
      briefVersion: flyerTemplate?.version ?? null,
      requestedDueDate: '2027-01-06',
      scheduleMonth: '2027-01',
      createdAt: hoursAgo(22),
      startedAt: hoursAgo(14),
      resolvedAt: null,
    },
    {
      ticketNumber: 'DLT-270202-K1',
      title: 'Flyer Operator Forklift Kelas 2 — Marketing Q1',
      description: 'Brief flyer khusus klien logistik, metode Classical 4 hari, lokasi Bekasi TC Delta.',
      serviceType: 'dkv' as const,
      priority: 'medium' as const,
      status: 'queued' as const,
      userId: intang.id,
      departmentId: intang.departmentId,
      assignedAgentId: didit.id,
      categoryId: catByService.get('dkv') ?? null,
      briefTemplateId: flyerTemplate?.id ?? null,
      briefVersion: flyerTemplate?.version ?? null,
      requestedDueDate: '2027-01-12',
      scheduleMonth: '2027-01',
      createdAt: hoursAgo(9),
      startedAt: null,
      resolvedAt: null,
    },
    {
      ticketNumber: 'DLT-270203-U1',
      title: 'Revisi UX Halaman Pendaftaran Training Mobile',
      description: 'Sederhanakan form agar nyaman diisi peserta lewat smartphone.',
      serviceType: 'uiux' as const,
      priority: 'high' as const,
      status: 'in_progress' as const,
      userId: ata.id,
      departmentId: ata.departmentId,
      assignedAgentId: kevin.id,
      categoryId: catByService.get('uiux') ?? null,
      briefTemplateId: null,
      briefVersion: null,
      requestedDueDate: '2027-01-09',
      scheduleMonth: null,
      createdAt: hoursAgo(16),
      startedAt: hoursAgo(8),
      resolvedAt: null,
    },
    {
      ticketNumber: 'DLT-270204-U2',
      title: 'Desain Dashboard Monitoring Peserta PIC',
      description: 'Perlu tampilan ringkas status berkas peserta per batch pelatihan.',
      serviceType: 'uiux' as const,
      priority: 'medium' as const,
      status: 'in_review' as const,
      userId: arinda.id,
      departmentId: arinda.departmentId,
      assignedAgentId: kevin.id,
      categoryId: catByService.get('uiux') ?? null,
      briefTemplateId: null,
      briefVersion: null,
      requestedDueDate: '2027-01-11',
      scheduleMonth: null,
      createdAt: hoursAgo(28),
      startedAt: hoursAgo(18),
      resolvedAt: null,
    },
    {
      ticketNumber: 'DLT-270205-I1',
      title: 'Gangguan Akses VPN & Email Kantor',
      description: 'Koneksi VPN putus berulang saat membuka aplikasi internal Finance.',
      serviceType: 'it' as const,
      priority: 'medium' as const,
      status: 'open' as const,
      userId: rinaFin.id,
      departmentId: rinaFin.departmentId,
      assignedAgentId: null,
      categoryId: catByService.get('it') ?? null,
      briefTemplateId: null,
      briefVersion: null,
      requestedDueDate: null,
      scheduleMonth: null,
      createdAt: hoursAgo(6),
      startedAt: null,
      resolvedAt: null,
    },
    {
      ticketNumber: 'DLT-270206-I2',
      title: 'Setup Laptop & Akses Folder DNP',
      description: 'Permintaan instalasi software kerja dan akses shared drive DNP.',
      serviceType: 'it' as const,
      priority: 'medium' as const,
      status: 'in_progress' as const,
      userId: dheas.id,
      departmentId: dheas.departmentId,
      assignedAgentId: aryo.id,
      categoryId: catByService.get('it') ?? null,
      briefTemplateId: null,
      briefVersion: null,
      requestedDueDate: null,
      scheduleMonth: null,
      createdAt: hoursAgo(12),
      startedAt: hoursAgo(4),
      resolvedAt: null,
    },
    {
      ticketNumber: 'DLT-270207-I3',
      title: 'Upgrade RAM Workstation Desain DKV',
      description: 'Tiket internal dari agent Didit: workstation lambat saat render file flyer besar.',
      serviceType: 'it' as const,
      priority: 'medium' as const,
      status: 'open' as const,
      userId: didit.id,
      departmentId: didit.departmentId,
      assignedAgentId: kevin.id,
      categoryId: catByService.get('it') ?? null,
      briefTemplateId: null,
      briefVersion: null,
      requestedDueDate: null,
      scheduleMonth: null,
      createdAt: hoursAgo(3),
      startedAt: null,
      resolvedAt: null,
    },
    {
      ticketNumber: 'DLT-270208-I4',
      title: 'Reset Akses Portal Karyawan Operasional',
      description: 'Akun sudah kembali aktif dan verifikasi selesai.',
      serviceType: 'it' as const,
      priority: 'high' as const,
      status: 'resolved' as const,
      userId: ata.id,
      departmentId: ata.departmentId,
      assignedAgentId: aryo.id,
      categoryId: catByService.get('it') ?? null,
      briefTemplateId: null,
      briefVersion: null,
      requestedDueDate: null,
      scheduleMonth: null,
      createdAt: hoursAgo(15),
      startedAt: hoursAgo(13),
      resolvedAt: hoursAgo(2),
    },
  ];

  const inserted = [];
  for (const s of sampleTickets) {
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
      note: `Prioritas otomatis: ${s.priority}`,
    });

    await db.insert(ticketMessages).values({
      ticketId: row.id,
      senderId: s.userId,
      senderType: 'user',
      body: s.description,
      isInternal: false,
      source: 'web',
    });

    if (s.briefTemplateId && flyerTemplate) {
      await db.insert(ticketBriefs).values({
        ticketId: row.id,
        briefTemplateId: s.briefTemplateId,
        templateVersion: flyerTemplate.version,
        answersJson: {
          training_name: s.title,
          method: s.ticketNumber.includes('M1') ? 'Blended' : 'Classical',
          location: 'Bekasi, TC Delta',
        },
        summaryText: s.description,
      });
    }
  }

  await recomputeQueueInDb('it');
  await recomputeQueueInDb('uiux');
  await recomputeQueueInDb('dkv');

  // Seed fresh notifications/reminders
  const notifRows = [
    {
      userId: didit.id,
      ticketId: inserted[0].id,
      title: `Tiket prioritas utama: ${inserted[0].ticketNumber}`,
      body: 'Sri Enggarwati (Management) menunggu draft Flyer Ahli K3 Umum.',
      type: 'assigned',
      isRead: false,
    },
    {
      userId: kevin.id,
      ticketId: inserted[6].id,
      title: `Tiket internal dari Didit: ${inserted[6].ticketNumber}`,
      body: 'Upgrade RAM Workstation Desain DKV ditugaskan kepada Anda.',
      type: 'assigned',
      isRead: false,
    },
    {
      userId: aryo.id,
      ticketId: inserted[5].id,
      title: `Pengingat tiket: ${inserted[5].ticketNumber}`,
      body: 'Dheas (DNP) menunggu update setup laptop & akses folder.',
      type: 'reply',
      isRead: false,
    },
    {
      userId: sri.id,
      ticketId: inserted[0].id,
      title: `Tiket diproses: ${inserted[0].ticketNumber}`,
      body: 'Didit (DKV) sedang mengerjakan Flyer Ahli K3 Umum.',
      type: 'status_changed',
      isRead: false,
    },
    {
      userId: ata.id,
      ticketId: inserted[7].id,
      title: `Tiket selesai: ${inserted[7].ticketNumber}`,
      body: 'Aryo (IT) telah menyelesaikan reset akses portal.',
      type: 'status_changed',
      isRead: false,
    },
  ];
  if (adminUser) {
    notifRows.push({
      userId: adminUser.id,
      ticketId: inserted[0].id,
      title: `Pengingat MGT: ${inserted[0].ticketNumber}`,
      body: 'Permintaan Sri Enggarwati (Management) sedang dikerjakan oleh Didit.',
      type: 'priority_override',
      isRead: false,
    });
  }
  await db.insert(notifications).values(notifRows);

  console.log(
    `Cleanup & seed complete: ${REAL_USERS.length} real users inserted (HR & GA removed, admin kept), ${inserted.length} tickets seeded, queues recomputed, ${notifRows.length} notifications created.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});


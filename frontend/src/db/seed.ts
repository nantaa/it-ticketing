import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { getDb } from './index';
import {
  briefTemplates,
  categories,
  departments,
  slaRules,
  trainingCourses,
  users,
} from './schema';
import { TRAINING_COURSES_SEED } from './training-courses-data';

async function seed() {
  const db = getDb();

  // 1. Departments (Management takes highest priority)
  const deptSeed = [
    { name: 'Management', description: 'Direksi & Manajemen (prioritas tertinggi)', defaultPriority: 'critical' as const, priorityRank: 1 },
    { name: 'Operasional', description: 'Operasional & Training', defaultPriority: 'high' as const, priorityRank: 2 },
    { name: 'Marketing', description: 'Tim Marketing', defaultPriority: 'medium' as const, priorityRank: 3 },
    { name: 'Finance', description: 'Finance & Accounting', defaultPriority: 'medium' as const, priorityRank: 3 },
    { name: 'DNP', description: 'Divisi DNP', defaultPriority: 'medium' as const, priorityRank: 3 },
    { name: 'PIC', description: 'Person In Charge (PIC)', defaultPriority: 'medium' as const, priorityRank: 3 },
    { name: 'BSI', description: 'Divisi BSI', defaultPriority: 'medium' as const, priorityRank: 3 },
    { name: 'IT & Digital', description: 'IT, UI/UX, dan DKV', defaultPriority: 'medium' as const, priorityRank: 3 },
    { name: 'HR & GA', description: 'Human Resources & General Affairs', defaultPriority: 'medium' as const, priorityRank: 3 },
    { name: 'Other', description: 'Departemen lainnya', defaultPriority: 'low' as const, priorityRank: 4 },
  ];

  for (const d of deptSeed) {
    await db
      .insert(departments)
      .values(d)
      .onConflictDoUpdate({
        target: departments.name,
        set: { defaultPriority: d.defaultPriority, priorityRank: d.priorityRank },
      });
  }

  const allDepts = await db.select().from(departments);
  const deptId = (name: string) => allDepts.find((d) => d.name === name)?.id ?? null;

  // 2. Demo Users (change passwords immediately after first deploy!)
  const passwordHash = await bcrypt.hash('password', 10);
  const userSeed = [
    { name: 'Admin Delta', email: 'admin@delta.co.id', passwordHash, role: 'admin' as const, departmentId: deptId('IT & Digital') },
    { name: 'Direktur Delta', email: 'management@delta.co.id', passwordHash, role: 'user' as const, departmentId: deptId('Management') },
    { name: 'Budi Agent', email: 'budi@delta.co.id', passwordHash, role: 'agent' as const, departmentId: deptId('IT & Digital') },
    { name: 'Karyawan Delta', email: 'user@delta.co.id', passwordHash, role: 'user' as const, departmentId: deptId('Marketing & Sales') },
  ];

  for (const u of userSeed) {
    await db.insert(users).values(u).onConflictDoNothing({ target: users.email });
  }

  // 3. Client Brief Templates (DKV / Design)
  const templateSeed = [
    {
      slug: 'training_special',
      name: 'Client Brief - Flyer Pelatihan K3',
      serviceType: 'dkv' as const,
      version: 1,
      schemaJson: {
        spec: 'flyer-request-form-spec.md',
        sections: [
          { key: 'requester', label: 'Pemohon' },
          { key: 'logo_photo', label: 'Logo & Foto' },
          { key: 'training', label: 'Pelatihan' },
          { key: 'schedule', label: 'Metode, Jadwal & Lokasi' },
          { key: 'requirements', label: 'Persyaratan Peserta (teks pada flyer)' },
          { key: 'facilities', label: 'Fasilitas & Sertifikat' },
          { key: 'contact', label: 'Kontak & Catatan' },
        ],
      },
    },
    {
      slug: 'zoom_background',
      name: 'Client Brief - Custom Zoom Background',
      serviceType: 'dkv' as const,
      version: 1,
      schemaJson: {
        sections: [
          {
            key: 'zoom_specs',
            label: 'Spesifikasi Zoom Background',
            fields: [
              {
                key: 'format',
                label: 'Format',
                type: 'dropdown',
                options: ['standard_16_9', 'mirror_friendly', 'event_special'],
              },
              {
                key: 'elements',
                label: 'Elemen Branding',
                type: 'checkbox_group',
                options: ['logo_delta', 'logo_klien', 'judul_acara', 'tanggal'],
              },
            ],
          },
        ],
      },
    },
    {
      slug: 'banner',
      name: 'Client Brief - Banner',
      serviceType: 'dkv' as const,
      version: 1,
      schemaJson: {
        variants: ['standard', 'custom'],
        sections: [
          {
            key: 'banner_standard',
            label: 'Checklist Standar',
            fields: [
              {
                key: 'checklist',
                label: 'Elemen Standar',
                type: 'checkbox_group',
                options: ['logo_delta', 'judul_event', 'tanggal_event', 'lokasi'],
                show_when: { variant: 'standard' },
              },
            ],
          },
          {
            key: 'banner_custom',
            label: 'Checklist Custom',
            fields: [
              {
                key: 'dimensions',
                label: 'Ukuran Custom',
                type: 'text',
                required: true,
                show_when: { variant: 'custom' },
              },
              {
                key: 'extra_logo',
                label: 'Tambahkan Logo Tambahan',
                type: 'checkbox',
                show_when: { variant: 'custom' },
              },
            ],
          },
        ],
      },
    },
  ];

  for (const t of templateSeed) {
    await db
      .insert(briefTemplates)
      .values(t)
      .onConflictDoUpdate({
        target: briefTemplates.slug,
        set: { name: t.name, serviceType: t.serviceType, schemaJson: t.schemaJson },
      });
  }

  // 4. Default Service Categories
  const existingCats = await db.select().from(categories);
  if (existingCats.length === 0) {
    const flyerTpl = (await db.select().from(briefTemplates).where(eq(briefTemplates.slug, 'training_special')))[0];
    await db.insert(categories).values([
      { name: 'Hardware & Laptop', description: 'Perangkat keras dan laptop karyawan', serviceType: 'it', estimatedTurnaroundHours: 16 },
      { name: 'Jaringan & Akun', description: 'WiFi, VPN, email, dan akses sistem', serviceType: 'it', estimatedTurnaroundHours: 8 },
      { name: 'UI/UX Redesign & Audit', description: 'Wireframe, prototype, dan UX review', serviceType: 'uiux', estimatedTurnaroundHours: 48 },
      { name: 'Flyer Pelatihan K3', description: 'Brief flyer pelatihan KEMNAKER/BNSP', serviceType: 'dkv', estimatedTurnaroundHours: 24, defaultBriefTemplateId: flyerTpl?.id ?? null },
      { name: 'Zoom Background & Banner', description: 'Materi visual event dan Zoom', serviceType: 'dkv', estimatedTurnaroundHours: 16 },
    ]);
  }

  // 5. All 115 Official KEMNAKER & BNSP Training Courses
  for (let i = 0; i < TRAINING_COURSES_SEED.length; i++) {
    const c = TRAINING_COURSES_SEED[i];
    await db
      .insert(trainingCourses)
      .values({
        name: c.name,
        certificationBody: c.certificationBody,
        categoryGroup: c.categoryGroup,
        jp: c.jp,
        days: c.days,
        defaultMethod: c.defaultMethod,
        isActive: true,
        sortOrder: i + 1,
      })
      .onConflictDoUpdate({
        target: trainingCourses.name,
        set: {
          certificationBody: c.certificationBody,
          categoryGroup: c.categoryGroup,
          jp: c.jp,
          days: c.days,
          defaultMethod: c.defaultMethod,
          sortOrder: i + 1,
        },
      });
  }

  // 6. Default SLA Rules
  const slaSeed = [
    { priority: 'critical' as const, responseTimeMinutes: 15, resolutionTimeMinutes: 240 },
    { priority: 'high' as const, responseTimeMinutes: 60, resolutionTimeMinutes: 480 },
    { priority: 'medium' as const, responseTimeMinutes: 180, resolutionTimeMinutes: 1440 },
    { priority: 'low' as const, responseTimeMinutes: 480, resolutionTimeMinutes: 2880 },
  ];
  for (const s of slaSeed) {
    await db.insert(slaRules).values(s).onConflictDoNothing({ target: slaRules.priority });
  }

  console.log(`Seed complete: ${TRAINING_COURSES_SEED.length} courses, ${templateSeed.length} templates, ${deptSeed.length} departments.`);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});


import { formatDateListId, formatShortDateId, humanizeDocument, humanizeEquipment } from './brief-labels';

export interface CourseLookupItem {
  name: string;
  jp: number;
  days: number;
  certificationBody?: string;
}

export interface FlyerResultSuccess {
  ok: true;
  title: string;
  dueDate: string | null;
  warnings: string[];
  summaryText: string;
  answersJson: {
    requester: { name: string; email: string; due_date: string | null };
    training: { type: string; jp: number; days: number; certification_body?: string };
    schedule: {
      method: 'Classical' | 'Online' | 'Blended';
      dates?: string[];
      online?: string[];
      offline?: string[];
      location?: string;
    };
    requirements: {
      diploma_level: string;
      diploma_major: string;
      exclusions: string[];
      documents: string[];
      equipment: string[];
      photo_background?: string;
      min_2_years?: boolean;
    };
    facilities: string[];
    certificates: string[];
    cp: string | null;
    extra_info: string;
  };
}

export type FlyerResult =
  | FlyerResultSuccess
  | { ok: false; errors: Record<string, string[]> };

const FACILITY_LABELS: Record<string, string> = {
  emodul: 'E-Modul',
  ebahan_presentasi: 'E-Bahan Presentasi',
  pin_ahli_k3: 'Pin Ahli K3',
  training_kit_souvenir: 'Training Kit & Souvenir',
  lunch: 'Makan siang & coffee break',
};

const CERTIFICATE_LABELS: Record<string, string> = {
  sertifikat: 'Sertifikat',
  skp: 'SKP',
  lisensi: 'Lisensi',
  esertifikat: 'E-Sertifikat',
};

function toBool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return ['true', '1', 'yes', 'on'].includes(value.toLowerCase());
  if (value === undefined || value === null) return fallback;
  return Boolean(value);
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return Array.from(new Set(value.map(String).map((s) => s.trim()).filter(Boolean))).sort();
}

export function processTrainingFlyer(
  answers: Record<string, unknown>,
  requester: { name: string; email: string },
  courseLookup: CourseLookupItem[],
  files: { hasClientLogoFile: boolean }
): FlyerResult {
  const errors: Record<string, string[]> = {};
  const warnings: string[] = [];

  const trainingType = typeof answers.training_type === 'string' ? answers.training_type.trim() : '';
  if (!trainingType) {
    errors['answers.training_type'] = ['Jenis pelatihan wajib dipilih.'];
  }

  let trainingName = trainingType;
  let jp: number | null =
    answers.jp !== undefined && answers.jp !== null && answers.jp !== ''
      ? Number(answers.jp)
      : null;
  let days: number | null =
    answers.days !== undefined && answers.days !== null && answers.days !== ''
      ? Number(answers.days)
      : null;

  if (trainingType === 'Lainnya') {
    const custom = typeof answers.training_custom === 'string' ? answers.training_custom.trim() : '';
    if (!custom) {
      errors['answers.training_custom'] = ['Nama pelatihan wajib diisi untuk pilihan Lainnya.'];
    } else {
      trainingName = custom;
    }
    if (jp === null || Number.isNaN(jp)) {
      errors['answers.jp'] = ['JP wajib diisi untuk pilihan Lainnya.'];
    }
    if (days === null || Number.isNaN(days)) {
      errors['answers.days'] = ['Jumlah hari wajib diisi untuk pilihan Lainnya.'];
    }
  } else if (trainingType) {
    const found = courseLookup.find((c) => c.name === trainingType);
    if (found) {
      jp = jp ?? found.jp;
      days = days ?? found.days;
    }
    if (jp === null || Number.isNaN(jp)) errors['answers.jp'] = ['JP wajib diisi.'];
    if (days === null || Number.isNaN(days)) errors['answers.days'] = ['Jumlah hari wajib diisi.'];
  }

  const hasClientLogo = toBool(answers.has_client_logo, false);
  if (hasClientLogo && !files.hasClientLogoFile) {
    errors['client_logo'] = ['Upload logo klien wajib jika Tambahkan logo klien dicentang.'];
  }

  const methodRaw = typeof answers.method === 'string' ? answers.method : 'Classical';
  if (!['Classical', 'Online', 'Blended'].includes(methodRaw)) {
    errors['answers.method'] = ['Metode pelatihan tidak valid.'];
  }
  const method = methodRaw as 'Classical' | 'Online' | 'Blended';

  const schedule: FlyerResultSuccess['answersJson']['schedule'] = { method };
  let allDates: string[] = [];

  if (method === 'Blended') {
    const online = toStringArray(answers.dates_online);
    const offline = toStringArray(answers.dates_offline);
    if (online.length === 0) errors['answers.dates_online'] = ['Tanggal sesi online wajib diisi.'];
    if (offline.length === 0) errors['answers.dates_offline'] = ['Tanggal sesi offline wajib diisi.'];
    const overlap = online.filter((d) => offline.includes(d));
    if (overlap.length > 0) {
      errors['answers.dates_offline'] = [`Tanggal online dan offline tidak boleh sama: ${overlap.join(', ')}`];
    }
    schedule.online = online;
    schedule.offline = offline;
    schedule.location =
      typeof answers.location === 'string' && answers.location.trim()
        ? answers.location.trim()
        : 'Bekasi, TC Delta';
    allDates = [...online, ...offline];
  } else if (method === 'Online') {
    const dates = toStringArray(answers.dates);
    if (dates.length === 0) errors['answers.dates'] = ['Tanggal pelatihan wajib diisi.'];
    schedule.dates = dates;
    allDates = dates;
  } else {
    const dates = toStringArray(answers.dates);
    if (dates.length === 0) errors['answers.dates'] = ['Tanggal pelatihan wajib diisi.'];
    schedule.dates = dates;
    schedule.location =
      typeof answers.location === 'string' && answers.location.trim()
        ? answers.location.trim()
        : 'Bekasi, TC Delta';
    allDates = dates;
  }

  const cpMode = typeof answers.cp_mode === 'string' ? answers.cp_mode : 'Dikosongkan';
  let cpValue: string | null = null;
  if (cpMode === 'Isi sendiri') {
    const cpText = typeof answers.cp_text === 'string' ? answers.cp_text.trim() : '';
    if (!cpText) {
      errors['answers.cp_text'] = ['Nama dan nomor WhatsApp wajib diisi jika CP diisi sendiri.'];
    } else {
      cpValue = cpText;
    }
  }

  const diplomaLevel = typeof answers.diploma_level === 'string' ? answers.diploma_level : 'D3';
  if (!['SMP', 'SMA', 'D3', 'S1'].includes(diplomaLevel)) {
    errors['answers.diploma_level'] = ['Ijazah minimal tidak valid.'];
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const sortedAll = Array.from(new Set(allDates)).sort();
  if (days !== null && sortedAll.length !== days) {
    warnings.push(`Jumlah tanggal dipilih (${sortedAll.length}) berbeda dari jumlah hari (${days}).`);
  }

  const exclusions: string[] = [];
  if (toBool(answers.exclude_computer, true)) exclusions.push('Teknik Komputer');
  if (typeof answers.exclude_other === 'string' && answers.exclude_other.trim()) {
    exclusions.push(answers.exclude_other.trim());
  }

  const documents: string[] = [];
  const docMap: Array<[string, string]> = [
    ['ktp', 'req_ktp'],
    ['photo', 'req_photo'],
    ['work_letter', 'req_work_letter'],
    ['statement', 'req_statement'],
    ['cv', 'req_cv'],
    ['health', 'req_health'],
  ];
  for (const [outKey, inKey] of docMap) {
    if (toBool(answers[inKey], true)) documents.push(outKey);
  }

  const equipment: string[] = [];
  for (const eqKey of ['safety_shoes', 'safety_helmet', 'phone', 'laptop']) {
    if (toBool(answers[eqKey], true)) equipment.push(eqKey);
  }

  const requirements: FlyerResultSuccess['answersJson']['requirements'] = {
    diploma_level: diplomaLevel,
    diploma_major: typeof answers.diploma_major === 'string' ? answers.diploma_major : 'Teknik',
    exclusions,
    documents,
    equipment,
  };
  if (documents.includes('photo')) {
    const bg = answers.photo_background;
    requirements.photo_background = bg === 'Biru' ? 'Biru' : 'Merah';
  }
  if (documents.includes('work_letter')) {
    requirements.min_2_years = toBool(answers.min_2_years, false);
  }

  const facilities = Object.keys(FACILITY_LABELS).filter((key) => {
    if (key === 'lunch' && method === 'Online') return false;
    return toBool(answers[key], true);
  });

  const certificates = Object.keys(CERTIFICATE_LABELS).filter((key) => toBool(answers[key], true));

  const dueDate = typeof answers.due_date === 'string' && answers.due_date ? answers.due_date : null;
  const extraInfo = typeof answers.extra_info === 'string' ? answers.extra_info : '';
  const firstDate = sortedAll[0] ?? '-';
  const lastDate = sortedAll[sortedAll.length - 1] ?? '-';
  const title = `Request flyer: ${trainingName} (${firstDate} to ${lastDate})`;

  const facilityTexts = facilities.map((key) =>
    key === 'lunch' && method === 'Blended'
      ? 'Makan siang & coffee break 2x saat sesi offline'
      : FACILITY_LABELS[key]
  );
  const certTexts = certificates.map((key) => CERTIFICATE_LABELS[key]);

  const docTexts = documents.map((key) => {
    if (key === 'photo' && requirements.photo_background) {
      return `Pas foto (background ${requirements.photo_background})`;
    }
    if (key === 'work_letter' && requirements.min_2_years) {
      return 'Surat keterangan kerja (min. 2 tahun pengalaman)';
    }
    return humanizeDocument(key);
  });

  const matchedCourse = courseLookup.find((c) => c.name === trainingType);
  const certBody = matchedCourse?.certificationBody ?? undefined;

  const summaryLines = [
    '1. Pemohon',
    `- Nama: ${requester.name}`,
    `- Email: ${requester.email}`,
    `- Flyer dibutuhkan tanggal: ${formatShortDateId(dueDate)}`,
    '',
    '2. Logo & Foto',
    `- Tambahkan logo klien: ${hasClientLogo ? 'Ya' : 'Tidak'}`,
    '',
    '3. Pelatihan',
    `- Jenis: ${trainingName}`,
    ...(certBody ? [`- Sertifikasi: ${certBody}`] : []),
    `- JP: ${jp}`,
    `- Jumlah hari: ${days}`,
    '',
    '4. Metode, Jadwal & Lokasi',
    `- Metode: ${method}`,
    method === 'Blended'
      ? `- Online: ${formatDateListId(schedule.online)} | Offline: ${formatDateListId(schedule.offline)}`
      : `- Tanggal: ${formatDateListId(schedule.dates)}`,
    ...(method !== 'Online' ? [`- Lokasi: ${schedule.location}`] : []),
    '',
    '5. Persyaratan Peserta (teks pada flyer)',
    `- Ijazah minimal: ${diplomaLevel} ${requirements.diploma_major}`.trim(),
    `- Kecuali: ${exclusions.join(', ') || '-'}`,
    `- Dokumen: ${docTexts.join(', ') || '-'}`,
    `- Perlengkapan: ${equipment.map(humanizeEquipment).join(', ') || '-'}`,
    '',
    '6. Fasilitas & Sertifikat',
    `- Fasilitas: ${facilityTexts.join(', ') || '-'}`,
    `- Sertifikat: ${certTexts.join(', ') || '-'}`,
    '',
    '7. Kontak & Catatan',
    `- CP di flyer: ${cpValue ?? 'Dikosongkan'}`,
    `- Info tambahan: ${extraInfo || '-'}`,
  ];

  return {
    ok: true,
    title,
    dueDate,
    warnings,
    summaryText: summaryLines.join('\n'),
    answersJson: {
      requester: { name: requester.name, email: requester.email, due_date: dueDate },
      training: {
        type: trainingName,
        jp: Number(jp),
        days: Number(days),
        ...(certBody ? { certification_body: certBody } : {}),
      },
      schedule,
      requirements,
      facilities,
      certificates,
      cp: cpValue,
      extra_info: extraInfo,
    },
  };
}


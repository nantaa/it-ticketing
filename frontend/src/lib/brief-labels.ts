export const DOCUMENT_LABELS: Record<string, string> = {
  ktp: 'Scan KTP',
  photo: 'Pasfoto',
  work_letter: 'Surat keterangan kerja',
  statement: 'Surat pernyataan kesediaan (bermaterai)',
  cv: 'Curriculum vitae',
  health: 'Surat keterangan sehat',
};

export const EQUIPMENT_LABELS: Record<string, string> = {
  safety_shoes: 'Safety shoes',
  safety_helmet: 'Safety helmet',
  phone: 'Handphone untuk absensi',
  laptop: 'Laptop',
};

export function humanizeDocument(key: string): string {
  const trimmed = key.trim();
  return DOCUMENT_LABELS[trimmed] ?? trimmed.replace(/_/g, ' ');
}

export function humanizeEquipment(key: string): string {
  const trimmed = key.trim();
  return EQUIPMENT_LABELS[trimmed] ?? trimmed.replace(/_/g, ' ');
}

const MONTHS_ID_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export function formatShortDateId(iso?: string | null): string {
  if (!iso) return '-';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!match) return iso;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIdx < 0 || monthIdx > 11 || !day) return iso;
  return `${day} ${MONTHS_ID_SHORT[monthIdx]} ${year}`;
}

export function formatDateListId(dates?: string[] | null): string {
  if (!dates || dates.length === 0) return '-';
  return dates.map((d) => formatShortDateId(d)).join(', ');
}

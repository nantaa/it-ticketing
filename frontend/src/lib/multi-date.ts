export interface CalendarCell {
  iso: string;
  day: number;
  inMonth: boolean;
}

export interface BlendedDates {
  online: string[];
  offline: string[];
}

export const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const DAY_NAMES_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export function parseMonthKey(key: string): { year: number; monthIndex: number } {
  const [y, m] = key.split('-').map(Number);
  return { year: y || 2027, monthIndex: Math.min(11, Math.max(0, (m || 1) - 1)) };
}

export function toMonthKey(year: number, monthIndex: number): string {
  return `${year}-${pad2(monthIndex + 1)}`;
}

export function nextMonthKey(key: string, offset = 1): string {
  const { year, monthIndex } = parseMonthKey(key);
  const d = new Date(Date.UTC(year, monthIndex + offset, 1));
  return toMonthKey(d.getUTCFullYear(), d.getUTCMonth());
}

export function formatMonthLabel(key: string): string {
  const { year, monthIndex } = parseMonthKey(key);
  return `${MONTH_NAMES_ID[monthIndex]} ${year}`;
}

export function toggleSingleDate(dates: string[], iso: string): string[] {
  const set = new Set(dates);
  if (set.has(iso)) {
    set.delete(iso);
  } else {
    set.add(iso);
  }
  return Array.from(set).sort();
}

export interface RangeOptions {
  skipSundays?: boolean;
}

export function isSunday(iso: string): boolean {
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.getUTCDay() === 0;
}

export function expandDateRange(
  startIso: string,
  endIso: string,
  options?: RangeOptions
): string[] {
  const start = new Date(`${startIso}T00:00:00Z`);
  const end = new Date(`${endIso}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return [];
  const [from, to] = start <= end ? [start, end] : [end, start];
  const skipSundays = options?.skipSundays ?? false;
  const result: string[] = [];
  const cursor = new Date(from);
  let safety = 0;
  while (cursor <= to && safety < 180) {
    if (!skipSundays || cursor.getUTCDay() !== 0) {
      result.push(
        formatIsoDate(cursor.getUTCFullYear(), cursor.getUTCMonth(), cursor.getUTCDate())
      );
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    safety += 1;
  }
  return result;
}

export function mergeDateRange(
  existing: string[],
  startIso: string,
  endIso: string,
  options?: RangeOptions
): string[] {
  const set = new Set(existing);
  for (const iso of expandDateRange(startIso, endIso, options)) {
    set.add(iso);
  }
  return Array.from(set).sort();
}

/**
 * Resolve the starting anchor date for a double-click range selection.
 * During a browser double-click on `targetIso`, the preceding click(detail=1)
 * may have already moved `lastClicked` to `targetIso`, so fall back to `prevAnchor`.
 */
export function resolveRangeAnchor(
  lastClicked: string | null,
  prevAnchor: string | null,
  targetIso: string
): string | null {
  if (lastClicked && lastClicked !== targetIso) return lastClicked;
  if (prevAnchor && prevAnchor !== targetIso) return prevAnchor;
  return null;
}

/**
 * Merge a consecutive date range into the target Blended bucket while removing
 * overlapping dates from the opposite bucket.
 */
export function mergeBlendedDateRange(
  current: BlendedDates,
  startIso: string,
  endIso: string,
  target: 'online' | 'offline',
  options?: RangeOptions
): BlendedDates {
  const other = target === 'online' ? 'offline' : 'online';
  const merged = mergeDateRange(current[target], startIso, endIso, options);
  const mergedSet = new Set(merged);
  const cleanedOther = current[other].filter((d) => !mergedSet.has(d));
  return target === 'online'
    ? { online: merged, offline: cleanedOther }
    : { online: cleanedOther, offline: merged };
}

/**
 * Toggle a date in Blended mode. Assigning a date to one mode automatically
 * removes it from the opposite mode so overlap is impossible by design.
 */
export function toggleBlendedDate(
  current: BlendedDates,
  iso: string,
  target: 'online' | 'offline'
): BlendedDates {
  const other = target === 'online' ? 'offline' : 'online';
  const nextTarget = toggleSingleDate(current[target], iso);
  const isNowSelected = nextTarget.includes(iso);
  const nextOther = isNowSelected
    ? current[other].filter((d) => d !== iso)
    : current[other];

  return target === 'online'
    ? { online: nextTarget, offline: nextOther }
    : { online: nextOther, offline: nextTarget };
}

/**
 * Build a Monday-first calendar grid for a given year and 0-indexed month.
 */
export function buildMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstOfMonth = new Date(Date.UTC(year, monthIndex, 1));
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const prevMonthDays = new Date(Date.UTC(year, monthIndex, 0)).getUTCDate();

  // Convert JS getUTCDay() (0=Sun..6=Sat) to Monday-first offset (0=Mon..6=Sun)
  const leading = (firstOfMonth.getUTCDay() + 6) % 7;
  const cells: CalendarCell[] = [];

  for (let i = leading - 1; i >= 0; i -= 1) {
    const d = prevMonthDays - i;
    const prevDate = new Date(Date.UTC(year, monthIndex - 1, d));
    cells.push({
      iso: formatIsoDate(prevDate.getUTCFullYear(), prevDate.getUTCMonth(), prevDate.getUTCDate()),
      day: d,
      inMonth: false,
    });
  }

  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push({
      iso: formatIsoDate(year, monthIndex, d),
      day: d,
      inMonth: true,
    });
  }

  const trailing = (7 - (cells.length % 7)) % 7;
  for (let d = 1; d <= trailing; d += 1) {
    const nextDate = new Date(Date.UTC(year, monthIndex + 1, d));
    cells.push({
      iso: formatIsoDate(nextDate.getUTCFullYear(), nextDate.getUTCMonth(), nextDate.getUTCDate()),
      day: d,
      inMonth: false,
    });
  }

  return cells;
}


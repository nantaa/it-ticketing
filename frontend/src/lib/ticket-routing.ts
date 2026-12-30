import type { ServiceTrack } from './queue';

/**
 * Default representative ("Penanggung Jawab") email per service track.
 * - IT Support: Aryo (Kevin also handles IT as backup)
 * - UI / UX: Kevin
 * - DKV (Design): Didit
 */
export const DEFAULT_ASSIGNEE_BY_TRACK: Record<ServiceTrack, string> = {
  it: 'aryo@gmail.com',
  uiux: 'kevin@gmail.com',
  dkv: 'didit@gmail.com',
};

export function getDefaultAssigneeEmail(serviceType: ServiceTrack): string {
  return DEFAULT_ASSIGNEE_BY_TRACK[serviceType];
}

export function isValidDeliverableUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}


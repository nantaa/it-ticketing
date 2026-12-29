import { describe, expect, it } from 'vitest';
import { getSlaStatus, timeAgo } from '../utils';

describe('utils safe Indonesian formatting', () => {
  it('returns fallback dash instead of Invalid Date on missing or invalid input', () => {
    expect(timeAgo(undefined)).toBe('-');
    expect(timeAgo(null)).toBe('-');
    expect(timeAgo('not-a-date')).toBe('-');
  });

  it('uses Indonesian labels for recent timestamps', () => {
    const justNow = new Date(Date.now() - 10_000).toISOString();
    expect(timeAgo(justNow)).toBe('Baru saja');

    const minsAgo = new Date(Date.now() - 5 * 60_000).toISOString();
    expect(timeAgo(minsAgo)).toBe('5 mnt lalu');
  });

  it('uses high-contrast light-theme SLA colors and Indonesian labels', () => {
    const noSla = getSlaStatus(undefined);
    expect(noSla.label).toBe('Tanpa SLA');

    const breached = getSlaStatus(new Date(Date.now() - 30 * 60_000).toISOString());
    expect(breached.label).toContain('Terlambat');
    expect(breached.color).toContain('700');

    const ok = getSlaStatus(new Date(Date.now() + 180 * 60_000).toISOString());
    expect(ok.label).toContain('Tersisa');
    expect(ok.color).toContain('700');
  });
});


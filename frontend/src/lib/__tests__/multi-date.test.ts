import { describe, expect, it } from 'vitest';
import {
  buildMonthGrid,
  expandDateRange,
  mergeBlendedDateRange,
  resolveRangeAnchor,
  toggleBlendedDate,
  toggleSingleDate,
  nextMonthKey,
} from '../multi-date';

describe('multi-date calendar helpers', () => {
  it('toggles single date on and off sorted', () => {
    const added = toggleSingleDate(['2027-01-15'], '2027-01-11');
    expect(added).toEqual(['2027-01-11', '2027-01-15']);
    const removed = toggleSingleDate(added, '2027-01-11');
    expect(removed).toEqual(['2027-01-15']);
  });

  it('expands a Shift+Click consecutive range in either direction', () => {
    expect(expandDateRange('2027-01-11', '2027-01-14')).toEqual([
      '2027-01-11',
      '2027-01-12',
      '2027-01-13',
      '2027-01-14',
    ]);
    expect(expandDateRange('2027-01-14', '2027-01-12')).toEqual([
      '2027-01-12',
      '2027-01-13',
      '2027-01-14',
    ]);
  });

  it('prevents overlapping Online and Offline dates in Blended mode', () => {
    const first = toggleBlendedDate(
      { online: ['2027-01-11'], offline: ['2027-01-12'] },
      '2027-01-12',
      'online'
    );
    expect(first.online).toEqual(['2027-01-11', '2027-01-12']);
    expect(first.offline).toEqual([]);

    const second = toggleBlendedDate(first, '2027-01-11', 'offline');
    expect(second.online).toEqual(['2027-01-12']);
    expect(second.offline).toEqual(['2027-01-11']);
  });

  it('builds a Monday-first month grid with correct day count', () => {
    const grid = buildMonthGrid(2027, 0); // January 2027
    const inMonth = grid.filter((c) => c.inMonth);
    expect(inMonth).toHaveLength(31);
    expect(inMonth[0].iso).toBe('2027-01-01');
    expect(inMonth[30].iso).toBe('2027-01-31');
    expect(grid.length % 7).toBe(0);
  });

  it('advances YYYY-MM across year boundaries', () => {
    expect(nextMonthKey('2026-12')).toBe('2027-01');
    expect(nextMonthKey('2027-01')).toBe('2027-02');
  });

  it('resolves range anchor correctly on double-click of end date', () => {
    // Normal flow: click 12 -> double-click 22 (first click of dblclick moved lastClicked to 22)
    expect(resolveRangeAnchor('2027-01-22', '2027-01-12', '2027-01-22')).toBe('2027-01-12');
    // Reverse or direct dblclick where lastClicked is still different
    expect(resolveRangeAnchor('2027-01-12', null, '2027-01-22')).toBe('2027-01-12');
    // No prior distinct anchor
    expect(resolveRangeAnchor('2027-01-12', null, '2027-01-12')).toBeNull();
    expect(resolveRangeAnchor(null, null, '2027-01-12')).toBeNull();
  });

  it('merges a range in Blended mode while removing overlap from the opposite tab', () => {
    const next = mergeBlendedDateRange(
      { online: ['2027-01-10'], offline: ['2027-01-13', '2027-01-14', '2027-01-20'] },
      '2027-01-12',
      '2027-01-15',
      'online'
    );
    expect(next.online).toEqual([
      '2027-01-10',
      '2027-01-12',
      '2027-01-13',
      '2027-01-14',
      '2027-01-15',
    ]);
    expect(next.offline).toEqual(['2027-01-20']);
  });
});


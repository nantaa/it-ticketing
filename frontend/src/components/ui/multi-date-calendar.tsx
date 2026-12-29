'use client';

import { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  buildMonthGrid,
  DAY_NAMES_ID,
  expandDateRange,
  formatMonthLabel,
  isSunday,
  mergeBlendedDateRange,
  mergeDateRange,
  nextMonthKey,
  parseMonthKey,
  resolveRangeAnchor,
  toggleBlendedDate,
  toggleSingleDate,
  type BlendedDates,
} from '@/lib/multi-date';

interface MultiDateCalendarProps {
  mode: 'single' | 'blended';
  monthKey: string;
  onMonthChange?: (nextMonthKey: string) => void;
  lockMonth?: boolean;
  dates?: string[];
  onDatesChange?: (next: string[]) => void;
  blended?: BlendedDates;
  onBlendedChange?: (next: BlendedDates) => void;
  error?: string;
}

export function MultiDateCalendar({
  mode,
  monthKey,
  onMonthChange,
  lockMonth = false,
  dates = [],
  onDatesChange,
  blended = { online: [], offline: [] },
  onBlendedChange,
  error,
}: MultiDateCalendarProps) {
  const [activeBlendedTab, setActiveBlendedTab] = useState<'online' | 'offline'>('online');
  const [skipSundays, setSkipSundays] = useState(true);
  const [anchorIso, setAnchorIso] = useState<string | null>(null);
  const [hoveredIso, setHoveredIso] = useState<string | null>(null);

  const lastClickedRef = useRef<string | null>(null);
  const prevAnchorRef = useRef<string | null>(null);

  const { year, monthIndex } = parseMonthKey(monthKey);
  const cells = buildMonthGrid(year, monthIndex);

  const previewSet = useMemo(() => {
    if (!anchorIso || !hoveredIso || anchorIso === hoveredIso) return new Set<string>();
    return new Set(expandDateRange(anchorIso, hoveredIso, { skipSundays }));
  }, [anchorIso, hoveredIso, skipSundays]);

  const applyRange = (startIso: string, endIso: string) => {
    const opts = { skipSundays };
    if (mode === 'blended') {
      if (!onBlendedChange) return;
      onBlendedChange(mergeBlendedDateRange(blended, startIso, endIso, activeBlendedTab, opts));
      return;
    }
    if (!onDatesChange) return;
    onDatesChange(mergeDateRange(dates, startIso, endIso, opts));
  };

  const resetAnchors = () => {
    lastClickedRef.current = null;
    prevAnchorRef.current = null;
    setAnchorIso(null);
    setHoveredIso(null);
  };

  const handleDayClick = (iso: string, shiftKey: boolean, detail: number) => {
    // Ignore the second click of a double-click so it doesn't flicker/deselect before onDoubleClick fires
    if (detail >= 2) return;

    if (shiftKey && lastClickedRef.current) {
      applyRange(lastClickedRef.current, iso);
      prevAnchorRef.current =
        lastClickedRef.current !== iso ? lastClickedRef.current : prevAnchorRef.current;
      lastClickedRef.current = iso;
      setAnchorIso(iso);
      return;
    }

    if (mode === 'blended') {
      if (!onBlendedChange) return;
      onBlendedChange(toggleBlendedDate(blended, iso, activeBlendedTab));
    } else {
      if (!onDatesChange) return;
      onDatesChange(toggleSingleDate(dates, iso));
    }

    if (lastClickedRef.current !== iso) {
      prevAnchorRef.current = lastClickedRef.current;
    }
    lastClickedRef.current = iso;
    setAnchorIso(iso);
  };

  const handleDayDoubleClick = (iso: string) => {
    const startIso = resolveRangeAnchor(lastClickedRef.current, prevAnchorRef.current, iso);
    if (!startIso) return;
    applyRange(startIso, iso);
    prevAnchorRef.current = startIso;
    lastClickedRef.current = iso;
    setAnchorIso(null);
    setHoveredIso(null);
  };

  const handleClear = () => {
    resetAnchors();
    if (mode === 'blended') {
      onBlendedChange?.({ online: [], offline: [] });
    } else {
      onDatesChange?.([]);
    }
  };

  const onlineSet = new Set(blended.online);
  const offlineSet = new Set(blended.offline);
  const singleSet = new Set(dates);
  const totalSelected = mode === 'blended' ? onlineSet.size + offlineSet.size : singleSet.size;

  return (
    <div className="space-y-3">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {!lockMonth && onMonthChange && (
            <button
              type="button"
              onClick={() => onMonthChange(nextMonthKey(monthKey, -1))}
              className="p-1.5 rounded border border-[#DCE1E7] bg-white text-[#4B5563] hover:text-[#111827] hover:border-[#9CA3AF] transition-colors"
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          <span className="text-sm font-semibold text-[#111827] min-w-[132px] text-center tabular">
            {formatMonthLabel(monthKey)}
          </span>
          {!lockMonth && onMonthChange && (
            <button
              type="button"
              onClick={() => onMonthChange(nextMonthKey(monthKey, 1))}
              className="p-1.5 rounded border border-[#DCE1E7] bg-white text-[#4B5563] hover:text-[#111827] hover:border-[#9CA3AF] transition-colors"
              aria-label="Bulan berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs text-[#4B5563] tabular">
          <span>
            <strong className="text-[#111827]">{totalSelected}</strong> tanggal dipilih
          </span>
          {totalSelected > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="text-[#6B7280] underline hover:text-[#B91C1C] transition-colors"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Blended segmented switch (zero overlap by design) */}
      {mode === 'blended' && (
        <div className="inline-flex border-b border-[#DCE1E7] gap-6" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeBlendedTab === 'online'}
            onClick={() => {
              resetAnchors();
              setActiveBlendedTab('online');
            }}
            className={`pb-2 text-xs font-semibold border-b-2 transition-colors ${
              activeBlendedTab === 'online'
                ? 'border-[#0F3D6E] text-[#0F3D6E]'
                : 'border-transparent text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            Tanggal online <span className="tabular">({onlineSet.size})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeBlendedTab === 'offline'}
            onClick={() => {
              resetAnchors();
              setActiveBlendedTab('offline');
            }}
            className={`pb-2 text-xs font-semibold border-b-2 transition-colors ${
              activeBlendedTab === 'offline'
                ? 'border-[#B45309] text-[#B45309]'
                : 'border-transparent text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            Tanggal offline <span className="tabular">({offlineSet.size})</span>
          </button>
        </div>
      )}

      {/* Calendar grid */}
      <div
        className="bg-white border border-[#DCE1E7] rounded-lg p-3"
        onMouseLeave={() => setHoveredIso(null)}
      >
        <div className="grid grid-cols-7 gap-1 mb-1">
          {DAY_NAMES_ID.map((day, idx) => (
            <div
              key={day}
              className={`text-center text-[11px] font-medium py-1 ${
                idx === 6 ? 'text-[#B91C1C]' : 'text-[#6B7280]'
              }`}
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell) => {
            const isOnline = mode === 'blended' && onlineSet.has(cell.iso);
            const isOffline = mode === 'blended' && offlineSet.has(cell.iso);
            const isSingle = mode === 'single' && singleSet.has(cell.iso);
            const isSelected = isSingle || isOnline || isOffline;
            const sunday = isSunday(cell.iso);
            const inPreview = !isSelected && previewSet.has(cell.iso);

            let cellStyle = cell.inMonth
              ? sunday
                ? 'text-[#B91C1C] hover:bg-[#FEF2F2]'
                : 'text-[#111827] hover:bg-[#EFF2F5]'
              : 'text-[#9CA3AF] hover:bg-[#F6F7F9]';

            if (inPreview) {
              cellStyle =
                mode === 'blended' && activeBlendedTab === 'offline'
                  ? 'bg-[#FEF3C7] text-[#92400E] font-medium'
                  : 'bg-[#E8F0FA] text-[#0F3D6E] font-medium';
            }

            if (isSingle || isOnline) {
              cellStyle = 'bg-[#0F3D6E] text-white font-semibold hover:bg-[#0B2E54]';
            } else if (isOffline) {
              cellStyle = 'bg-[#B45309] text-white font-semibold hover:bg-[#92400E]';
            }

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={(e) => handleDayClick(cell.iso, e.shiftKey, e.detail)}
                onDoubleClick={() => handleDayDoubleClick(cell.iso)}
                onMouseEnter={() => setHoveredIso(cell.iso)}
                aria-pressed={isSelected}
                aria-label={cell.iso}
                className={`h-10 sm:h-9 rounded-md text-xs tabular transition-colors select-none ${cellStyle}`}
              >
                {cell.day}
              </button>
            );
          })}
        </div>

        <div className="mt-2.5 pt-2.5 border-t border-[#EFF2F5] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-[#6B7280]">
          <p>
            Klik tanggal awal, lalu <strong className="text-[#374151]">klik ganda</strong> tanggal akhir (atau <kbd className="px-1 py-0.5 bg-[#EFF2F5] rounded text-[#374151]">Shift</kbd> + klik) untuk blok rentang. Klik tanggal terpilih untuk membatalkan satu per satu.
          </p>
          <label className="inline-flex items-center gap-1.5 text-[#374151] whitespace-nowrap cursor-pointer">
            <input
              type="checkbox"
              checked={skipSundays}
              onChange={(e) => setSkipSundays(e.target.checked)}
              className="rounded border-[#CBD5E1] text-[#0F3D6E] focus:ring-[#0F3D6E]"
            />
            Lewati hari Minggu
          </label>
        </div>
      </div>

      {error && <p className="text-xs text-[#B91C1C] font-medium">{error}</p>}
    </div>
  );
}

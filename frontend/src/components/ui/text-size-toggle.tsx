'use client';

import { useEffect, useState } from 'react';

export type TextScale = 'normal' | 'large' | 'xlarge';

const STORAGE_KEY = 'delta-text-scale';
const SCALE_MAP: Record<TextScale, string> = {
  normal: '100%',
  large: '112.5%',
  xlarge: '125%',
};

const LABELS: Array<{ key: TextScale; label: string; title: string; sizeClass: string }> = [
  { key: 'normal', label: 'A', title: 'Ukuran teks standar', sizeClass: 'text-xs' },
  { key: 'large', label: 'A+', title: 'Ukuran teks besar', sizeClass: 'text-[13px]' },
  { key: 'xlarge', label: 'A++', title: 'Ukuran teks sangat besar', sizeClass: 'text-sm' },
];

export function TextSizeToggle() {
  const [scale, setScale] = useState<TextScale>('normal');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as TextScale | null;
      if (saved && saved in SCALE_MAP) {
        setScale(saved);
        document.documentElement.style.fontSize = SCALE_MAP[saved];
      }
    } catch {
      /* ignore storage errors */
    }
  }, []);

  const applyScale = (next: TextScale) => {
    setScale(next);
    document.documentElement.style.fontSize = SCALE_MAP[next];
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore storage errors */
    }
  };

  return (
    <div
      role="group"
      aria-label="Ukuran teks"
      className="inline-flex items-center bg-[#F1F5F9] rounded-md p-0.5"
    >
      {LABELS.map((item) => {
        const active = scale === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => applyScale(item.key)}
            title={item.title}
            aria-label={item.title}
            aria-pressed={active}
            className={`px-2 h-7 rounded font-semibold transition-colors ${item.sizeClass} ${
              active
                ? 'bg-white text-[#0F3D6E] shadow-sm'
                : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}


'use client';
import { getSlaStatus } from '@/lib/utils';
import { useEffect, useState } from 'react';

export function SlaCountdown({ deadline, status }: { deadline?: string; status: string }) {
  const [mounted, setMounted] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (status === 'resolved' || status === 'closed') return;
    const interval = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(interval);
  }, [status, deadline]);

  if (status === 'resolved' || status === 'closed') {
    return <span className="text-xs text-slate-500">—</span>;
  }

  // Don't render on server — time-dependent output causes hydration mismatch
  if (!mounted) return <span className="text-xs text-slate-500">—</span>;

  const sla = getSlaStatus(deadline);

  return (
    <span className={`text-xs font-medium ${sla.color}`} suppressHydrationWarning>
      {sla.label}
    </span>
  );
}


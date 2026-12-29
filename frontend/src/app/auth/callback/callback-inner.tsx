'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function AuthCallbackInner() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/login');
  }, [router]);

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center">
      <div className="flex items-center gap-2 text-sm text-[#4B5563]">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Mengalihkan ke halaman masuk...</span>
      </div>
    </div>
  );
}

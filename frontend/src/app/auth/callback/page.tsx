'use client';
import { Suspense } from 'react';
import { Loader2, Zap } from 'lucide-react';
import dynamic from 'next/dynamic';

// Dynamically import the client component that uses useSearchParams
const AuthCallbackInner = dynamic(() => import('./callback-inner'), { ssr: false });

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center">
        <div className="text-center space-y-3">
          <p className="text-base font-bold text-[#0F3D6E]">Delta Ticketing</p>
          <div className="flex items-center justify-center gap-2 text-[#4B5563]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">Memproses masuk...</span>
          </div>
        </div>
      </div>
    }>
      <AuthCallbackInner />
    </Suspense>
  );
}

'use client';
import { Suspense } from 'react';
import { Loader2, Zap } from 'lucide-react';
import dynamic from 'next/dynamic';

// Dynamically import the client component that uses useSearchParams
const AuthCallbackInner = dynamic(() => import('./callback-inner'), { ssr: false });

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0d1117] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 shadow-lg shadow-sky-500/25">
            <Zap className="w-7 h-7 text-white" />
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">Signing you in...</span>
          </div>
        </div>
      </div>
    }>
      <AuthCallbackInner />
    </Suspense>
  );
}

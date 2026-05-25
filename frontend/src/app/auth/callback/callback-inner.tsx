'use client';
import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { mockUsers } from '@/lib/mock-data';
import { Loader2, Zap } from 'lucide-react';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:8000';

export default function AuthCallbackInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { login } = useAuthStore();

  useEffect(() => {
    const token = params.get('token');
    const name  = params.get('name');
    const role  = params.get('role');
    const error = params.get('error');

    if (error) {
      router.replace(`/login?error=${error}`);
      return;
    }
    if (!token) {
      router.replace('/login?error=missing_token');
      return;
    }

    // In production: fetch /api/me with the token to get full user object.
    const existingUser = mockUsers.find((u) => u.name === name);
    const user = existingUser ?? {
      id: Date.now(),
      name: name ?? 'Google User',
      email: '',
      role: (role as 'admin' | 'agent' | 'user') ?? 'user',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    login(user, token);

    const destination = user.role === 'user' ? '/portal' : '/dashboard';
    router.replace(destination);
  }, [params, login, router]);

  return (
    <div className="min-h-screen bg-[#0d1117] flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 shadow-lg shadow-sky-500/25">
          <Zap className="w-7 h-7 text-white" />
        </div>
        <div className="flex items-center gap-2 text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm">Signing you in via Google...</span>
        </div>
      </div>
    </div>
  );
}

'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';

/**
 * Wraps any page that requires authentication.
 * Waits for Zustand persist rehydration before redirecting to avoid refresh loops.
 */
export function AuthGuard({ children, requiredRole }: {
  children: React.ReactNode;
  requiredRole?: 'user' | 'agent' | 'admin';
}) {
  const { isAuthenticated, user, _hasHydrated } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!_hasHydrated) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (requiredRole === 'admin' && user?.role !== 'admin') {
      router.replace('/dashboard');
    }
    if (requiredRole === 'agent' && !['agent', 'admin'].includes(user?.role ?? '')) {
      router.replace('/portal');
    }
  }, [_hasHydrated, isAuthenticated, user, router, requiredRole]);

  if (!_hasHydrated) return null;
  if (!isAuthenticated) return null;
  if (requiredRole === 'admin' && user?.role !== 'admin') return null;
  if (requiredRole === 'agent' && !['agent', 'admin'].includes(user?.role ?? '')) return null;

  return <>{children}</>;
}

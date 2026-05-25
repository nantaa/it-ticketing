'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';

/**
 * Wraps any page that requires authentication.
 * Redirects to /login if the user is not authenticated.
 */
export function AuthGuard({ children, requiredRole }: {
  children: React.ReactNode;
  requiredRole?: 'user' | 'agent' | 'admin';
}) {
  const { isAuthenticated, user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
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
  }, [isAuthenticated, user, router, requiredRole]);

  if (!isAuthenticated) return null;
  if (requiredRole === 'admin' && user?.role !== 'admin') return null;
  if (requiredRole === 'agent' && !['agent', 'admin'].includes(user?.role ?? '')) return null;

  return <>{children}</>;
}

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/portal-shell';
import { NotificationsView } from '@/components/notifications/notifications-view';
import { useAuthStore } from '@/lib/store';

export default function PortalNotificationsPage() {
  const router = useRouter();
  const { isAuthenticated, _hasHydrated } = useAuthStore();

  useEffect(() => {
    if (!_hasHydrated) return;
    if (!isAuthenticated) router.replace('/login');
  }, [_hasHydrated, isAuthenticated, router]);

  if (!_hasHydrated || !isAuthenticated) return null;

  return (
    <PortalShell>
      <NotificationsView ticketBasePath="/portal/tickets" />
    </PortalShell>
  );
}


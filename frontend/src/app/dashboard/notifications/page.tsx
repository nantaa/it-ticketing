'use client';

import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthGuard } from '@/components/layout/auth-guard';
import { NotificationsView } from '@/components/notifications/notifications-view';

export default function DashboardNotificationsPage() {
  return (
    <AuthGuard requiredRole="agent">
      <DashboardLayout>
        <NotificationsView ticketBasePath="/dashboard/tickets" />
      </DashboardLayout>
    </AuthGuard>
  );
}


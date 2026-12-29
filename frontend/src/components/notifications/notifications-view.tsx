'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  BellRing,
  CheckCheck,
  MessageSquare,
  RefreshCw,
  Ticket,
  UserCheck,
} from 'lucide-react';
import { DeltaHeroOrnament, EmptyDeskIllustration } from '@/components/ui/ornaments';
import { ListSkeletonRows } from '@/components/ui/skeleton';
import { useAuthStore, useNotificationStore } from '@/lib/store';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/utils';
import type { Notification } from '@/lib/types';

interface ApiNotificationRow {
  id: number;
  ticket_id?: number | null;
  title: string;
  body: string;
  type: string;
  is_read?: boolean;
  created_at: string;
}

const TYPE_META: Record<string, { label: string; icon: typeof Ticket; tone: string }> = {
  priority_override: {
    label: 'Pengingat prioritas',
    icon: AlertTriangle,
    tone: 'bg-[#FEF2F2] text-[#B91C1C]',
  },
  assigned: {
    label: 'Penugasan',
    icon: UserCheck,
    tone: 'bg-[#EAF1F8] text-[#0F3D6E]',
  },
  status_changed: {
    label: 'Status',
    icon: RefreshCw,
    tone: 'bg-[#ECFDF5] text-[#047857]',
  },
  reply: {
    label: 'Balasan',
    icon: MessageSquare,
    tone: 'bg-[#FEF3C7] text-[#B45309]',
  },
  ticket_created: {
    label: 'Tiket baru',
    icon: Ticket,
    tone: 'bg-[#EEF2FF] text-[#4338CA]',
  },
};

export function NotificationsView({ ticketBasePath }: { ticketBasePath: string }) {
  const router = useRouter();
  const { user, isAuthenticated, _hasHydrated } = useAuthStore();
  const { notifications, unreadCount, setNotifications, markRead, markAllRead } =
    useNotificationStore();

  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'all' | 'unread' | 'reminders'>('all');

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await api.notifications.list()) as {
        data?: ApiNotificationRow[];
        unread_count?: number;
      };
      const items: Notification[] = (res.data ?? []).map((row) => ({
        id: row.id,
        user_id: user?.id ?? 0,
        title: row.title,
        body: row.body,
        type: (row.type as Notification['type']) || 'ticket_created',
        data: row.ticket_id ? { ticket_id: row.ticket_id } : undefined,
        read_at: row.is_read ? row.created_at : undefined,
        created_at: row.created_at,
      }));
      setNotifications(items, res.unread_count);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, [setNotifications, user?.id]);

  useEffect(() => {
    if (!_hasHydrated || !isAuthenticated) return;
    fetchItems();
  }, [_hasHydrated, isAuthenticated, fetchItems]);

  const reminderItems = useMemo(
    () =>
      notifications.filter(
        (n) =>
          n.type === 'priority_override' ||
          n.title.toLowerCase().includes('pengingat') ||
          n.title.toLowerCase().includes('sla') ||
          n.title.toLowerCase().includes('review')
      ),
    [notifications]
  );

  const visible = useMemo(() => {
    if (tab === 'unread') return notifications.filter((n) => !n.read_at);
    if (tab === 'reminders') return reminderItems;
    return notifications;
  }, [notifications, reminderItems, tab]);

  const handleOpenItem = async (n: Notification) => {
    if (!n.read_at) {
      markRead(n.id);
      api.notifications.markRead(n.id).catch(() => {});
    }
    const ticketId = n.data?.ticket_id;
    if (ticketId) router.push(`${ticketBasePath}/${ticketId}`);
  };

  const handleMarkAll = async () => {
    try {
      await api.notifications.markAllRead();
    } catch {
      /* ignore */
    }
    markAllRead();
  };

  return (
    <div className="space-y-6 slide-in">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B2E54] via-[#0F3D6E] to-[#1A5A9E] text-white p-6 shadow-sm">
        <DeltaHeroOrnament className="hidden sm:block absolute right-0 top-0 h-full w-auto opacity-90" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 max-w-2xl">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center flex-shrink-0">
              <BellRing className="w-5 h-5 text-white" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Pengingat & Notifikasi</h1>
              <p className="text-sm text-white/80 mt-0.5 tabular">
                {unreadCount} pesan belum dibaca · {reminderItems.length} pengingat penting
              </p>
            </div>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAll}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-md bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#0F3D6E] transition-colors flex-shrink-0"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Tandai semua dibaca
            </button>
          )}
        </div>
      </div>

      <div className="flex overflow-x-auto border-b border-[#DCE1E7] gap-6" role="tablist">
        {[
          { key: 'all' as const, label: `Semua (${notifications.length})` },
          { key: 'unread' as const, label: `Belum dibaca (${unreadCount})` },
          { key: 'reminders' as const, label: `Pengingat (${reminderItems.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap -mb-px tabular ${
              tab === t.key
                ? 'border-[#0F3D6E] text-[#0F3D6E] font-semibold'
                : 'border-transparent text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <ListSkeletonRows rows={4} />
      ) : visible.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center shadow-sm">
          <EmptyDeskIllustration />
          <p className="text-sm font-semibold text-[#111827] mt-3">
            Tidak ada pesan pada kategori ini
          </p>
          <p className="text-xs text-[#6B7280] mt-1">
            Pengingat SLA, balasan tim, dan pembaruan status akan muncul di sini.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#DCE1E7] rounded-lg divide-y divide-[#EFF2F5] shadow-sm overflow-hidden">
          {visible.map((n) => {
            const meta = TYPE_META[n.type] ?? TYPE_META.ticket_created;
            const Icon = meta.icon;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => handleOpenItem(n)}
                className={`w-full text-left px-4 sm:px-5 py-4 flex items-start gap-3.5 hover:bg-[#F6F7F9] transition-colors ${
                  !n.read_at ? 'bg-[#F0F6FC]' : 'bg-white'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${meta.tone}`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#111827] flex items-center gap-2">
                      {n.title}
                      {!n.read_at && (
                        <span className="w-2 h-2 rounded-full bg-[#0F3D6E] inline-block" />
                      )}
                    </p>
                    <span className="text-[11px] text-[#6B7280] tabular">
                      {timeAgo(n.created_at)}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#4B5563] mt-1 leading-relaxed">
                    {n.body}
                  </p>
                  <span className="inline-block text-[11px] font-medium text-[#0F3D6E] mt-1.5">
                    {meta.label}
                    {n.data?.ticket_id ? ' · Buka tiket →' : ''}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}


'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck } from 'lucide-react';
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

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const { notifications, unreadCount, setNotifications, markRead, markAllRead } =
    useNotificationStore();

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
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
      /* ignore transient fetch failure */
    }
  }, [isAuthenticated, setNotifications, user?.id]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) loadNotifications();
  };

  const handleItemClick = async (n: Notification) => {
    if (!n.read_at) {
      markRead(n.id);
      api.notifications.markRead(n.id).catch(() => {});
    }
    const ticketId = n.data?.ticket_id;
    if (ticketId) {
      setOpen(false);
      const base = user?.role === 'user' ? '/portal/tickets' : '/dashboard/tickets';
      router.push(`${base}/${ticketId}`);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.notifications.markAllRead();
    } catch {
      /* ignore */
    }
    markAllRead();
  };

  return (
    <div className="relative">
      <button
        id="notification-bell"
        type="button"
        onClick={handleToggle}
        aria-label="Notifikasi"
        className="relative p-2 rounded-md text-[#4B5563] hover:text-[#111827] hover:bg-[#EFF2F5] transition-colors"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-[#B91C1C] text-[10px] font-semibold text-white flex items-center justify-center tabular">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-1.5 w-80 bg-white border border-[#DCE1E7] rounded-lg shadow-lg z-20 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#DCE1E7] flex items-center justify-between">
              <span className="text-sm font-semibold text-[#111827]">Notifikasi</span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 text-xs text-[#0F3D6E] hover:underline"
                >
                  <CheckCheck className="w-3.5 h-3.5" /> Tandai dibaca
                </button>
              )}
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-[#EFF2F5]">
              {notifications.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-[#6B7280]">
                  Belum ada notifikasi baru.
                </p>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleItemClick(n)}
                    className={`w-full text-left px-4 py-3 text-xs hover:bg-[#F6F7F9] transition-colors ${
                      !n.read_at ? 'bg-[#F0F5FB]' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-[#111827]">{n.title}</p>
                      {!n.read_at && (
                        <span className="mt-1 w-2 h-2 rounded-full bg-[#0F3D6E] flex-shrink-0" />
                      )}
                    </div>
                    <p className="text-[#4B5563] mt-0.5 line-clamp-2">{n.body}</p>
                    <p className="text-[11px] text-[#9CA3AF] mt-1">{timeAgo(n.created_at)}</p>
                  </button>
                ))
              )}
            </div>
            <div className="px-4 py-2 border-t border-[#DCE1E7] bg-[#F6F7F9]">
              <Link
                href={user?.role === 'user' ? '/portal/notifications' : '/dashboard/notifications'}
                onClick={() => setOpen(false)}
                className="block text-center text-xs font-semibold text-[#0F3D6E] hover:underline"
              >
                Lihat semua pengingat →
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

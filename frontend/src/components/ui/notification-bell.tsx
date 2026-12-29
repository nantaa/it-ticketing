'use client';

import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useAuthStore, useNotificationStore } from '@/lib/store';
import { api } from '@/lib/api';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { isAuthenticated } = useAuthStore();
  const { notifications, unreadCount, markAllRead } = useNotificationStore();

  useEffect(() => {
    if (!isAuthenticated) return;
    api.notifications.list().catch(() => {});
  }, [isAuthenticated]);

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
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifikasi"
        className="relative p-2 rounded-md text-[#4B5563] hover:text-[#111827] hover:bg-[#EFF2F5] transition-colors"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-[#B91C1C] text-[10px] font-semibold text-white flex items-center justify-center tabular">
            {unreadCount}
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
            <div className="max-h-64 overflow-y-auto divide-y divide-[#EFF2F5]">
              {notifications.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-[#6B7280]">
                  Belum ada notifikasi baru.
                </p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="px-4 py-3 text-xs">
                    <p className="font-semibold text-[#111827]">{n.title}</p>
                    <p className="text-[#4B5563] mt-0.5">{n.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

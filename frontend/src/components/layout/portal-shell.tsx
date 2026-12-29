'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, LogOut } from 'lucide-react';
import { useAuthStore } from '@/lib/store';
import { api } from '@/lib/api';

interface NotifItem {
  id: number;
  title: string;
  body: string;
}

const NAV_ITEMS = [
  { href: '/portal', label: 'Tiket saya', exact: true },
  { href: '/portal/queue', label: 'Antrean layanan', exact: false },
  { href: '/portal/tickets/new', label: 'Ajukan layanan', exact: false },
];

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, _hasHydrated, logout } = useAuthStore();

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<NotifItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!_hasHydrated || !isAuthenticated) return;
    fetch('/api/notifications', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setNotifs(Array.isArray(d.data) ? d.data : []);
        setUnreadCount(typeof d.unread_count === 'number' ? d.unread_count : 0);
      })
      .catch(() => {});
  }, [_hasHydrated, isAuthenticated]);

  const handleLogout = async () => {
    try {
      await api.auth.logout();
    } catch {
      /* ignore */
    }
    logout();
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827]">
      <header className="sticky top-0 z-30 bg-white border-b border-[#DCE1E7]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          <div className="flex items-center gap-8 min-w-0">
            <Link href="/portal" className="text-base font-bold tracking-tight text-[#0F3D6E] whitespace-nowrap">
              Delta Ticketing
            </Link>

            <nav className="hidden md:flex items-center gap-6" aria-label="Navigasi Portal">
              {NAV_ITEMS.map(({ href, label, exact }) => {
                const active = exact ? pathname === href : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`h-14 inline-flex items-center text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#0F3D6E] text-[#111827]'
                        : 'border-transparent text-[#4B5563] hover:text-[#111827]'
                    }`}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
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

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-80 max-w-[calc(100vw-2rem)] bg-white border border-[#DCE1E7] rounded-lg shadow-lg z-20 overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-[#DCE1E7] flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#111827]">Notifikasi</span>
                      <span className="text-xs text-[#6B7280] tabular">{unreadCount} baru</span>
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-[#EFF2F5]">
                      {notifs.length === 0 ? (
                        <p className="px-4 py-8 text-center text-xs text-[#6B7280]">
                          Belum ada notifikasi baru.
                        </p>
                      ) : (
                        notifs.map((n) => (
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

            {user && (
              <span className="hidden sm:inline text-xs font-medium text-[#4B5563] max-w-[140px] truncate px-1">
                {user.name}
              </span>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#4B5563] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors"
              title="Keluar"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>

        {/* Mobile navigation */}
        <nav className="md:hidden border-t border-[#DCE1E7] px-4 flex items-center gap-5 overflow-x-auto" aria-label="Navigasi Mobile">
          {NAV_ITEMS.map(({ href, label, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`py-2.5 text-xs font-medium border-b-2 whitespace-nowrap transition-colors ${
                  active
                    ? 'border-[#0F3D6E] text-[#111827]'
                    : 'border-transparent text-[#6B7280]'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">{children}</main>
    </div>
  );
}

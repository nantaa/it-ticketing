'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  ListOrdered,
  LogOut,
  Menu,
  Plus,
  Ticket,
  X,
} from 'lucide-react';
import { useAuthStore, useUiStore } from '@/lib/store';
import { api } from '@/lib/api';

interface NotifItem {
  id: number;
  title: string;
  body: string;
}

const NAV_ITEMS = [
  { href: '/portal', label: 'Tiket saya', icon: Ticket, exact: true },
  { href: '/portal/queue', label: 'Antrean layanan', icon: ListOrdered, exact: false },
  { href: '/portal/tickets/new', label: 'Ajukan layanan', icon: Plus, exact: false },
];

const PAGE_TITLE: Record<string, string> = {
  '/portal': 'Tiket saya',
  '/portal/queue': 'Antrean layanan',
  '/portal/tickets/new': 'Ajukan permintaan layanan',
};

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, _hasHydrated, logout } = useAuthStore();
  const { sidebarCollapsed, toggleSidebar } = useUiStore();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<NotifItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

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

  const title =
    PAGE_TITLE[pathname] ??
    (pathname.includes('/tickets/') ? 'Detail tiket' : 'Portal layanan');

  const navContent = (isDrawer: boolean) => (
    <>
      <div className="h-14 flex items-center justify-between px-4 border-b border-[#DCE1E7]">
        <Link
          href="/portal"
          className="text-base font-bold tracking-tight text-[#0F3D6E] whitespace-nowrap overflow-hidden"
        >
          {!isDrawer && sidebarCollapsed ? 'DT' : 'Delta Ticketing'}
        </Link>
        {isDrawer && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup menu"
            className="p-1.5 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-[#F6F7F9]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 px-2.5 py-4 space-y-0.5 overflow-y-auto" aria-label="Menu Portal">
        {NAV_ITEMS.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#EAF1F8] text-[#0F3D6E]'
                  : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F6F7F9]'
              }`}
            >
              <Icon className={`w-4 h-4 flex-shrink-0 ${active ? 'text-[#0F3D6E]' : 'text-[#6B7280]'}`} />
              {(isDrawer || !sidebarCollapsed) && <span>{label}</span>}
            </Link>
          );
        })}
      </nav>

      {(isDrawer || !sidebarCollapsed) && user && (
        <div className="border-t border-[#DCE1E7] px-4 py-3">
          <p className="text-xs font-semibold text-[#111827] truncate">{user.name}</p>
          <p className="text-[11px] text-[#6B7280] truncate">{user.email}</p>
        </div>
      )}
    </>
  );

  return (
    <div className="flex h-screen bg-[#F6F7F9] text-[#111827] overflow-hidden">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex relative flex-col h-full bg-white border-r border-[#DCE1E7] transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-16' : 'w-60'
        }`}
      >
        {navContent(false)}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Ubah lebar sidebar"
          className="absolute -right-3 top-16 w-6 h-6 rounded-full bg-white border border-[#DCE1E7] flex items-center justify-center text-[#6B7280] hover:text-[#111827] transition-colors"
        >
          {sidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </aside>

      {/* Mobile Slide-Over Hamburger Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex flex-col w-64 max-w-[80vw] h-full bg-white border-r border-[#DCE1E7] shadow-xl">
            {navContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-14 flex items-center justify-between px-4 sm:px-6 border-b border-[#DCE1E7] bg-white sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu"
              className="p-1.5 rounded-md text-[#4B5563] hover:text-[#111827] hover:bg-[#EFF2F5] lg:hidden transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm font-semibold text-[#111827]">{title}</h1>
          </div>

          <div className="flex items-center gap-2">
            {/* Notifications */}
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

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#4B5563] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-5xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}

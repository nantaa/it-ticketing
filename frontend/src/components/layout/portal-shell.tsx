'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BellRing,
  ChevronLeft,
  ChevronRight,
  ListOrdered,
  LogOut,
  Menu,
  Plus,
  Ticket,
  X,
} from 'lucide-react';
import { AvatarInitials } from '@/components/ui/avatar-initials';
import { DeltaLogo } from '@/components/ui/delta-logo';
import { NotificationBell } from '@/components/ui/notification-bell';
import { useAuthStore, useNotificationStore, useUiStore } from '@/lib/store';
import { api } from '@/lib/api';

const NAV_ITEMS = [
  { href: '/portal', label: 'Tiket saya', icon: Ticket, exact: true },
  { href: '/portal/queue', label: 'Antrean layanan', icon: ListOrdered, exact: false },
  { href: '/portal/notifications', label: 'Pengingat', icon: BellRing, exact: false, badge: true },
  { href: '/portal/tickets/new', label: 'Ajukan layanan', icon: Plus, exact: false },
];

const PAGE_TITLE: Record<string, string> = {
  '/portal': 'Tiket saya',
  '/portal/queue': 'Antrean layanan',
  '/portal/notifications': 'Pengingat & Notifikasi',
  '/portal/tickets/new': 'Ajukan permintaan layanan',
};

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const { unreadCount } = useNotificationStore();
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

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
        <Link href="/portal" className="overflow-hidden">
          <DeltaLogo compact={!isDrawer && sidebarCollapsed} />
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

      <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto" aria-label="Menu Portal">
        {NAV_ITEMS.map(({ href, label, icon: Icon, exact, badge }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#EAF1F8] text-[#0F3D6E]'
                  : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F6F7F9]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 flex-shrink-0 ${
                    active ? 'text-[#0F3D6E]' : 'text-[#6B7280]'
                  }`}
                />
                {(isDrawer || !sidebarCollapsed) && <span className="truncate">{label}</span>}
              </span>
              {badge && unreadCount > 0 && (isDrawer || !sidebarCollapsed) && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#B91C1C] text-white text-[10px] font-semibold flex items-center justify-center tabular">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {user && (
        <div className="border-t border-[#DCE1E7] px-3 py-3 flex items-center gap-2.5">
          <AvatarInitials name={user.name} size="sm" />
          {(isDrawer || !sidebarCollapsed) && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#111827] truncate">{user.name}</p>
              <p className="text-[11px] text-[#6B7280] truncate">{user.email}</p>
            </div>
          )}
        </div>
      )}
    </>
  );

  return (
    <div className="flex h-screen bg-[#EDF2F7] text-[#111827] overflow-hidden">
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
          className="absolute -right-3 top-16 w-6 h-6 rounded-full bg-white border border-[#DCE1E7] flex items-center justify-center text-[#6B7280] hover:text-[#111827] transition-colors shadow-sm"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="w-3.5 h-3.5" />
          ) : (
            <ChevronLeft className="w-3.5 h-3.5" />
          )}
        </button>
      </aside>

      {/* Mobile Slide-Over Hamburger Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex flex-col w-72 max-w-[82vw] h-full bg-white border-r border-[#DCE1E7] shadow-xl">
            {navContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="h-14 flex items-center justify-between px-4 sm:px-6 border-b border-[#DCE1E7] bg-white sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu"
              className="p-2 -ml-1 rounded-md text-[#4B5563] hover:text-[#111827] hover:bg-[#EFF2F5] lg:hidden transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm font-semibold text-[#111827] truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <NotificationBell />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-md text-xs font-medium text-[#4B5563] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 workspace-canvas relative">
          <svg
            viewBox="0 0 420 420"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none select-none fixed -right-24 -bottom-24 w-[440px] h-[440px] opacity-[0.07] z-0"
          >
            <path d="M210 24L396 348H24L210 24Z" stroke="#0F3D6E" strokeWidth="2.5" />
            <path d="M210 78L350 322H70L210 78Z" stroke="#0F3D6E" strokeWidth="2" />
            <path d="M210 132L304 296H116L210 132Z" fill="#0F3D6E" />
            <circle cx="210" cy="24" r="7" fill="#D97706" />
          </svg>
          <div className="max-w-5xl mx-auto relative z-10">{children}</div>
        </main>
      </div>
    </div>
  );
}

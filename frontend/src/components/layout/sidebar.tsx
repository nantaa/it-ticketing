'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BellRing,
  LayoutDashboard,
  Ticket,
  Users,
  BarChart3,
  ShieldCheck,
  Tag,
  Clock,
  X,
} from 'lucide-react';
import { AvatarInitials } from '@/components/ui/avatar-initials';
import { DeltaLogo } from '@/components/ui/delta-logo';
import { useUiStore, useAuthStore, useNotificationStore } from '@/lib/store';
import { cn } from '@/lib/utils';

const AGENT_NAV = [
  { label: 'Ringkasan', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Tiket', href: '/dashboard/tickets', icon: Ticket },
  { label: 'Pengingat', href: '/dashboard/notifications', icon: BellRing, badge: true },
];

const ADMIN_NAV = [
  { label: 'Ringkasan', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Tiket', href: '/dashboard/tickets', icon: Ticket },
  { label: 'Pengingat', href: '/dashboard/notifications', icon: BellRing, badge: true },
  { label: 'Pengguna', href: '/admin/users', icon: Users },
  { label: 'Peran & akses', href: '/admin/roles', icon: ShieldCheck },
  { label: 'Kategori', href: '/admin/categories', icon: Tag },
  { label: 'Aturan SLA', href: '/admin/sla', icon: Clock },
  { label: 'Laporan', href: '/admin/reports', icon: BarChart3 },
];

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarCollapsed, mobileMenuOpen, setMobileMenuOpen } = useUiStore();
  const { user } = useAuthStore();
  const { unreadCount } = useNotificationStore();

  const navItems = user?.role === 'admin' ? ADMIN_NAV : AGENT_NAV;

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname, setMobileMenuOpen]);

  const renderContent = (isDrawer: boolean) => (
    <div className="flex flex-col h-full relative overflow-hidden">
      <svg
        viewBox="0 0 240 240"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none select-none absolute -right-12 -bottom-10 w-52 h-52 opacity-15"
      >
        <path d="M120 12L228 200H12L120 12Z" stroke="#93C5FD" strokeWidth="1.5" />
        <path d="M120 56L196 184H44L120 56Z" stroke="#FFFFFF" strokeWidth="1.2" />
        <circle cx="120" cy="12" r="5" fill="#F59E0B" />
      </svg>

      <div className="h-14 flex items-center justify-between px-4 border-b border-white/10 relative z-10">
        <Link href="/dashboard" className="overflow-hidden">
          <DeltaLogo inverted compact={!isDrawer && sidebarCollapsed} />
        </Link>
        {isDrawer && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Tutup menu"
            className="p-1.5 rounded-md text-white/70 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto relative z-10" aria-label="Menu Admin">
        {navItems.map(({ label, href, icon: Icon, badge }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center justify-between gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                active
                  ? 'bg-white/15 text-white border-l-[3px] border-[#F59E0B] pl-[9px]'
                  : 'text-white/75 hover:text-white hover:bg-white/10'
              )}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={cn('w-4 h-4 flex-shrink-0', active ? 'text-[#FCD34D]' : 'text-white/65')} />
                {(isDrawer || !sidebarCollapsed) && <span className="truncate">{label}</span>}
              </span>
              {badge && unreadCount > 0 && (isDrawer || !sidebarCollapsed) && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#F59E0B] text-[#0B2E54] text-[10px] font-bold flex items-center justify-center tabular">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {user && (
        <div className="border-t border-white/10 px-3 py-3 flex items-center gap-2.5 relative z-10">
          <AvatarInitials name={user.name} size="sm" tone="neutral" />
          {(isDrawer || !sidebarCollapsed) && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{user.name}</p>
              <p className="text-[11px] text-white/60 truncate">{user.email}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex relative flex-col h-full sidebar-motif border-r border-[#0A294B] transition-[width] duration-200',
          sidebarCollapsed ? 'w-16' : 'w-60'
        )}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/45" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 flex flex-col w-64 max-w-[80vw] h-full sidebar-motif shadow-2xl">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}

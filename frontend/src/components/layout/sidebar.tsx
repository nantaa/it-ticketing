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
  ChevronLeft,
  ChevronRight,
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
  const { sidebarCollapsed, toggleSidebar, mobileMenuOpen, setMobileMenuOpen } = useUiStore();
  const { user } = useAuthStore();
  const { unreadCount } = useNotificationStore();

  const navItems = user?.role === 'admin' ? ADMIN_NAV : AGENT_NAV;

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname, setMobileMenuOpen]);

  const renderContent = (isDrawer: boolean) => (
    <>
      <div className="h-14 flex items-center justify-between px-4 border-b border-[#DCE1E7]">
        <Link href="/dashboard" className="overflow-hidden">
          <DeltaLogo compact={!isDrawer && sidebarCollapsed} />
        </Link>
        {isDrawer && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Tutup menu"
            className="p-1.5 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-[#F6F7F9]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 px-2.5 py-4 space-y-0.5 overflow-y-auto" aria-label="Menu Admin">
        {navItems.map(({ label, href, icon: Icon, badge }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center justify-between gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                active
                  ? 'bg-[#EAF1F8] text-[#0F3D6E]'
                  : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F6F7F9]'
              )}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={cn('w-4 h-4 flex-shrink-0', active ? 'text-[#0F3D6E]' : 'text-[#6B7280]')} />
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
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex relative flex-col h-full bg-white border-r border-[#DCE1E7] transition-[width] duration-200',
          sidebarCollapsed ? 'w-16' : 'w-60'
        )}
      >
        {renderContent(false)}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Ubah lebar sidebar"
          className="absolute -right-3 top-16 w-6 h-6 rounded-full bg-white border border-[#DCE1E7] flex items-center justify-center text-[#6B7280] hover:text-[#111827] transition-colors"
        >
          {sidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 flex flex-col w-64 max-w-[80vw] h-full bg-white border-r border-[#DCE1E7] shadow-xl">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}

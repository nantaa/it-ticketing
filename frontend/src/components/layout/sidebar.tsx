'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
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
import { useUiStore, useAuthStore } from '@/lib/store';
import { cn } from '@/lib/utils';

const AGENT_NAV = [
  { label: 'Ringkasan', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Tiket', href: '/dashboard/tickets', icon: Ticket },
];

const ADMIN_NAV = [
  { label: 'Ringkasan', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Tiket', href: '/dashboard/tickets', icon: Ticket },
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

  const navItems = user?.role === 'admin' ? ADMIN_NAV : AGENT_NAV;

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname, setMobileMenuOpen]);

  const renderContent = (isDrawer: boolean) => (
    <>
      <div className="h-14 flex items-center justify-between px-4 border-b border-[#DCE1E7]">
        <Link
          href="/dashboard"
          className="text-base font-bold tracking-tight text-[#0F3D6E] whitespace-nowrap overflow-hidden"
        >
          {!isDrawer && sidebarCollapsed ? 'DT' : 'Delta Ticketing'}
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
        {navItems.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                active
                  ? 'bg-[#EAF1F8] text-[#0F3D6E]'
                  : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F6F7F9]'
              )}
            >
              <Icon className={cn('w-4 h-4 flex-shrink-0', active ? 'text-[#0F3D6E]' : 'text-[#6B7280]')} />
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

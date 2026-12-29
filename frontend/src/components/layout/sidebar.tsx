'use client';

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
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  const { user } = useAuthStore();

  const navItems = user?.role === 'admin' ? ADMIN_NAV : AGENT_NAV;

  return (
    <aside
      className={cn(
        'relative flex flex-col h-full bg-white border-r border-[#DCE1E7] transition-[width] duration-200',
        sidebarCollapsed ? 'w-16' : 'w-60'
      )}
    >
      {/* Brand */}
      <div className="h-14 flex items-center px-4 border-b border-[#DCE1E7]">
        <Link href="/dashboard" className="text-base font-bold tracking-tight text-[#0F3D6E] whitespace-nowrap overflow-hidden">
          {sidebarCollapsed ? 'DT' : 'Delta Ticketing'}
        </Link>
      </div>

      {/* Nav */}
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
              {!sidebarCollapsed && <span>{label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Footer User */}
      {!sidebarCollapsed && user && (
        <div className="border-t border-[#DCE1E7] px-4 py-3">
          <p className="text-xs font-semibold text-[#111827] truncate">{user.name}</p>
          <p className="text-[11px] text-[#6B7280] truncate">{user.email}</p>
        </div>
      )}

      {/* Collapse Toggle */}
      <button
        type="button"
        onClick={toggleSidebar}
        aria-label="Ubah lebar sidebar"
        className="hidden lg:flex absolute -right-3 top-16 w-6 h-6 rounded-full bg-white border border-[#DCE1E7] items-center justify-center text-[#6B7280] hover:text-[#111827] transition-colors"
      >
        {sidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
      </button>
    </aside>
  );
}

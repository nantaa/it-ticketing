'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Ticket, Users, BarChart3,
  ChevronLeft, ChevronRight, Zap, Shield, ShieldCheck, Tag, Clock,
} from 'lucide-react';
import { useUiStore, useAuthStore } from '@/lib/store';
import { cn } from '@/lib/utils';

const AGENT_NAV = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Tiket', href: '/dashboard/tickets', icon: Ticket },
];

const ADMIN_NAV = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Tiket', href: '/dashboard/tickets', icon: Ticket },
  { label: 'Pengguna', href: '/admin/users', icon: Users },
  { label: 'Peran & Akses', href: '/admin/roles', icon: ShieldCheck },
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
        'relative flex flex-col h-full bg-white border-r border-slate-200 transition-all duration-300',
        sidebarCollapsed ? 'w-16' : 'w-60'
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-200">
        <div className="w-8 h-8 rounded-lg bg-sky-600 flex items-center justify-center flex-shrink-0">
          <Zap className="w-4 h-4 text-white" />
        </div>
        {!sidebarCollapsed && (
          <div className="overflow-hidden">
            <p className="text-sm font-bold text-slate-900 leading-none">Delta</p>
            <p className="text-[10px] text-slate-500 mt-0.5">IT, UI/UX &amp; DKV</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group',
                active
                  ? 'bg-sky-50 text-sky-700 border border-sky-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              )}
            >
              <Icon className={cn('w-4 h-4 flex-shrink-0', active ? 'text-sky-600' : 'text-slate-400 group-hover:text-slate-700')} />
              {!sidebarCollapsed && <span>{label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      {!sidebarCollapsed && user && (
        <div className="border-t border-slate-200 p-3">
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors">
            <div className="w-8 h-8 rounded-full bg-sky-600 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
              {user.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-white truncate">{user.name}</p>
              <p className="text-[10px] text-slate-500 capitalize">{user.role}</p>
            </div>
            <Shield className="w-3.5 h-3.5 text-slate-600 flex-shrink-0" />
          </div>
        </div>
      )}

      {/* Collapse Toggle */}
      <button
        onClick={toggleSidebar}
        className="absolute -right-3 top-6 w-6 h-6 bg-[#1a1f2e] border border-white/10 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors z-10"
      >
        {sidebarCollapsed
          ? <ChevronRight className="w-3 h-3 text-slate-400" />
          : <ChevronLeft className="w-3 h-3 text-slate-400" />}
      </button>
    </aside>
  );
}

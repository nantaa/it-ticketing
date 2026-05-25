'use client';
import { Search, Menu, LogOut } from 'lucide-react';
import { NotificationBell } from '@/components/ui/notification-bell';
import { useAuthStore, useUiStore } from '@/lib/store';
import { usePathname, useRouter } from 'next/navigation';
import { api } from '@/lib/api';

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/dashboard/tickets': 'Tickets',
  '/dashboard/tickets/new': 'New Ticket',
  '/admin/users': 'User Management',
  '/admin/categories': 'Categories',
  '/admin/sla': 'SLA Rules',
  '/admin/reports': 'Reports',
  '/portal': 'My Tickets',
  '/portal/tickets/new': 'Submit Ticket',
};

export function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { toggleSidebar } = useUiStore();
  const { user, logout } = useAuthStore();

  const title = PAGE_TITLES[pathname] ?? (pathname.includes('/tickets/') ? 'Ticket Detail' : 'Delta Helpdesk');

  const handleLogout = async () => {
    try { await api.auth.logout(); } catch { /* ignore — still clear local state */ }
    logout();
    router.push('/login');
  };

  return (
    <header className="h-14 flex items-center justify-between px-6 border-b border-white/[0.07] bg-[#0f1117]/80 backdrop-blur-md sticky top-0 z-30">
      {/* Left */}
      <div className="flex items-center gap-4">
        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded-lg hover:bg-white/5 transition-colors lg:hidden"
        >
          <Menu className="w-5 h-5 text-slate-400" />
        </button>
        <h1 className="text-sm font-semibold text-white">{title}</h1>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2">
        <div className="relative hidden md:flex items-center">
          <Search className="absolute left-3 w-4 h-4 text-slate-500" />
          <input
            id="topbar-search"
            type="text"
            placeholder="Search tickets..."
            className="h-8 pl-9 pr-4 text-xs bg-white/5 border border-white/10 rounded-lg text-slate-300 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500/50 w-52 transition-all focus:w-64"
          />
        </div>

        <NotificationBell />

        <button
          id="logout-btn"
          onClick={handleLogout}
          className="p-2 rounded-lg hover:bg-white/5 transition-colors text-slate-400 hover:text-red-400"
          title="Logout"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}

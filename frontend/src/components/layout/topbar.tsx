'use client';
import { Search, Menu, LogOut } from 'lucide-react';
import { NotificationBell } from '@/components/ui/notification-bell';
import { useAuthStore, useUiStore } from '@/lib/store';
import { usePathname, useRouter } from 'next/navigation';
import { api } from '@/lib/api';

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/dashboard/tickets': 'Daftar Tiket',
  '/dashboard/tickets/new': 'Tiket Baru',
  '/admin/users': 'Manajemen Pengguna',
  '/admin/roles': 'Peran & Hak Akses',
  '/admin/categories': 'Kategori Layanan',
  '/admin/sla': 'Aturan SLA',
  '/admin/reports': 'Laporan & Ringkasan',
  '/portal': 'Tiket Saya',
  '/portal/tickets/new': 'Ajukan Permintaan',
};

export function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { toggleSidebar } = useUiStore();
  const { user, logout } = useAuthStore();

  const title = PAGE_TITLES[pathname] ?? (pathname.includes('/tickets/') ? 'Detail Tiket' : 'Delta Ticketing');

  const handleLogout = async () => {
    try { await api.auth.logout(); } catch { /* ignore — still clear local state */ }
    logout();
    router.push('/login');
  };

  return (
    <header className="h-14 flex items-center justify-between px-6 border-b border-slate-200 bg-white/95 backdrop-blur-md sticky top-0 z-30">
      {/* Left */}
      <div className="flex items-center gap-4">
        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors lg:hidden"
        >
          <Menu className="w-5 h-5 text-slate-600" />
        </button>
        <h1 className="text-sm font-semibold text-slate-900">{title}</h1>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2">
        <div className="relative hidden md:flex items-center">
          <Search className="absolute left-3 w-4 h-4 text-slate-400" />
          <input
            id="topbar-search"
            type="text"
            placeholder="Cari tiket..."
            className="h-8 pl-9 pr-4 text-xs bg-slate-100 border border-slate-200 rounded-lg text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 w-52 transition-all focus:w-64"
          />
        </div>

        <NotificationBell />

        <button
          id="logout-btn"
          onClick={handleLogout}
          className="p-2 rounded-lg hover:bg-slate-100 transition-colors text-slate-500 hover:text-red-600"
          title="Keluar"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
